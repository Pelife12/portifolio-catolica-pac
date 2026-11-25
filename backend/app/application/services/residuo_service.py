"""Gestão do catálogo de resíduos da usina (base de conhecimento do traço).

Ciclo de vida:

    ativo  <->  inativo          desativar / reativar (sempre reversível)
      \\          /
       v        v
        lixeira                  mover para a lixeira (reversível: restaurar)
           |
           v
     excluído de vez             exclusão definitiva (sem volta)

- Restaurar da lixeira devolve o resíduo ao estado em que estava (ativo ou
  inativo), porque a lixeira só marca a data e não mexe no "ativo".
- Excluir de vez só vale para itens na lixeira: são dois passos de propósito.
- Excluir de vez não apaga histórico: cada leira guarda a cópia dos valores do
  resíduo usado na montagem.
- O nome continua reservado enquanto o resíduo estiver na lixeira.
"""

from datetime import UTC, datetime
from uuid import UUID

from app.application.dto.residuo import ResiduoAtualizar, ResiduoCriar, ResiduoResponse
from app.application.permissoes import exigir_gestao
from app.application.ports.repositorios import (
    AuditoriaRepository,
    ResiduoRepository,
    SituacaoDoResiduo,
)
from app.application.services.auditoria import registrar, valores_auditaveis
from app.domain.exceptions import EntidadeDuplicada, RecursoNaoEncontrado, RegraDeNegocioViolada
from app.infrastructure.database.models.enums import AcaoAuditoria
from app.infrastructure.database.models.residuo import Residuo
from app.infrastructure.database.models.usuario import Usuario


class ResiduoService:
    def __init__(
        self, residuo_repo: ResiduoRepository, auditoria_repo: AuditoriaRepository
    ) -> None:
        self._repo = residuo_repo
        self._auditoria_repo = auditoria_repo

    # ---------------------------------------------------------------- leitura
    async def listar(
        self, situacao: SituacaoDoResiduo, limite: int, deslocamento: int
    ) -> list[ResiduoResponse]:
        residuos = await self._repo.listar(situacao, limite, deslocamento)
        return [ResiduoResponse.model_validate(r) for r in residuos]

    async def obter(self, residuo_id: UUID) -> ResiduoResponse:
        return ResiduoResponse.model_validate(await self._obter_ou_falhar(residuo_id))

    # ---------------------------------------------------------- criar/editar
    async def criar(self, dados: ResiduoCriar, por: Usuario) -> ResiduoResponse:
        exigir_gestao(por.papel)
        nome = dados.nome.strip()
        await self._exigir_nome_livre(nome)
        residuo = await self._repo.adicionar(
            Residuo(
                nome=nome,
                categoria=dados.categoria,
                percentual_carbono=dados.percentual_carbono,
                percentual_nitrogenio=dados.percentual_nitrogenio,
                teor_umidade_percentual=dados.teor_umidade_percentual,
                ativo=True,
            )
        )
        await registrar(
            self._auditoria_repo,
            por.id,
            AcaoAuditoria.CRIAR,
            "residuo",
            residuo.id,
            valores_auditaveis(dados.model_dump()),
        )
        return ResiduoResponse.model_validate(residuo)

    async def atualizar(
        self, residuo_id: UUID, dados: ResiduoAtualizar, por: Usuario
    ) -> ResiduoResponse:
        exigir_gestao(por.papel)
        residuo = await self._obter_ou_falhar(residuo_id)
        if residuo.excluido_em is not None:
            raise RegraDeNegocioViolada("Restaure o resíduo da lixeira antes de editá-lo.")

        alteracoes = dados.model_dump(exclude_unset=True, exclude_none=True)
        if "nome" in alteracoes:
            alteracoes["nome"] = alteracoes["nome"].strip()
            if alteracoes["nome"] != residuo.nome:
                await self._exigir_nome_livre(alteracoes["nome"])

        antes = {campo: getattr(residuo, campo) for campo in alteracoes}
        for campo, valor in alteracoes.items():
            setattr(residuo, campo, valor)
        residuo = await self._repo.atualizar(residuo)

        await registrar(
            self._auditoria_repo,
            por.id,
            AcaoAuditoria.ATUALIZAR,
            "residuo",
            residuo.id,
            {"antes": valores_auditaveis(antes), "depois": valores_auditaveis(alteracoes)},
        )
        return ResiduoResponse.model_validate(residuo)

    # -------------------------------------------------------- ciclo de vida
    async def desativar(self, residuo_id: UUID, por: Usuario) -> ResiduoResponse:
        return await self._mudar_estado(residuo_id, por, "desativar", ativo=False)

    async def reativar(self, residuo_id: UUID, por: Usuario) -> ResiduoResponse:
        return await self._mudar_estado(residuo_id, por, "reativar", ativo=True)

    async def mover_para_lixeira(self, residuo_id: UUID, por: Usuario) -> ResiduoResponse:
        exigir_gestao(por.papel)
        residuo = await self._obter_ou_falhar(residuo_id)
        if residuo.excluido_em is not None:
            raise RegraDeNegocioViolada("O resíduo já está na lixeira.")
        residuo.excluido_em = datetime.now(UTC)
        return await self._salvar_e_registrar(residuo, por, "mover_para_lixeira")

    async def restaurar(self, residuo_id: UUID, por: Usuario) -> ResiduoResponse:
        exigir_gestao(por.papel)
        residuo = await self._obter_ou_falhar(residuo_id)
        if residuo.excluido_em is None:
            raise RegraDeNegocioViolada("O resíduo não está na lixeira.")
        residuo.excluido_em = None
        return await self._salvar_e_registrar(residuo, por, "restaurar")

    async def excluir_definitivamente(self, residuo_id: UUID, por: Usuario) -> None:
        exigir_gestao(por.papel)
        residuo = await self._obter_ou_falhar(residuo_id)
        if residuo.excluido_em is None:
            raise RegraDeNegocioViolada(
                "Só é possível excluir de vez um resíduo que esteja na lixeira."
            )
        dados = {"operacao": "excluir_definitivamente", "nome": residuo.nome}
        await self._repo.remover(residuo)
        await registrar(
            self._auditoria_repo, por.id, AcaoAuditoria.REMOVER, "residuo", residuo_id, dados
        )

    # ---------------------------------------------------------------- apoio
    async def _mudar_estado(
        self, residuo_id: UUID, por: Usuario, operacao: str, ativo: bool
    ) -> ResiduoResponse:
        exigir_gestao(por.papel)
        residuo = await self._obter_ou_falhar(residuo_id)
        if residuo.excluido_em is not None:
            raise RegraDeNegocioViolada("Restaure o resíduo da lixeira primeiro.")
        if residuo.ativo == ativo:
            situacao = "ativo" if ativo else "inativo"
            raise RegraDeNegocioViolada(f"O resíduo já está {situacao}.")
        residuo.ativo = ativo
        return await self._salvar_e_registrar(residuo, por, operacao)

    async def _salvar_e_registrar(
        self, residuo: Residuo, por: Usuario, operacao: str
    ) -> ResiduoResponse:
        residuo = await self._repo.atualizar(residuo)
        await registrar(
            self._auditoria_repo,
            por.id,
            AcaoAuditoria.ATUALIZAR,
            "residuo",
            residuo.id,
            {"operacao": operacao},
        )
        return ResiduoResponse.model_validate(residuo)

    async def _exigir_nome_livre(self, nome: str) -> None:
        existente = await self._repo.obter_por_nome(nome)
        if existente is None:
            return
        if existente.excluido_em is not None:
            raise EntidadeDuplicada(
                f"'{nome}' está na lixeira. Restaure-o ou exclua de vez antes de reutilizar o nome."
            )
        raise EntidadeDuplicada("Já existe um resíduo com esse nome.")

    async def _obter_ou_falhar(self, residuo_id: UUID) -> Residuo:
        residuo = await self._repo.obter_por_id(residuo_id)
        if residuo is None:
            raise RecursoNaoEncontrado("Resíduo não encontrado.")
        return residuo
