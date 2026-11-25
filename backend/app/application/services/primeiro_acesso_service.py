"""Primeiro acesso do gestor: cadastro obrigatório da usina.

Fluxo (a troca de senha fica no ContaService):
1. o gestor inicial troca a senha provisória;
2. cadastra a usina, a única da instalação;
3. escolhe quais resíduos do catálogo padrão a usina usa.

Os passos 2 e 3 acontecem numa única requisição e numa única transação: ou a
usina nasce com o catálogo escolhido, ou nada é gravado.
"""

from app.application.catalogo_de_residuos import CATALOGO_PADRAO
from app.application.dto.residuo import ResiduoPadraoResponse
from app.application.dto.usina import UsinaInicial, UsinaResponse
from app.application.permissoes import exigir_gestao
from app.application.ports.repositorios import (
    AuditoriaRepository,
    ResiduoRepository,
    UsinaRepository,
    UsuarioRepository,
)
from app.application.services.auditoria import registrar
from app.domain.exceptions import ConfiguracaoPendente, RegraDeNegocioViolada
from app.domain.services.cnpj import normalizar_cnpj
from app.infrastructure.database.models.enums import AcaoAuditoria
from app.infrastructure.database.models.residuo import Residuo
from app.infrastructure.database.models.usina import Usina
from app.infrastructure.database.models.usuario import Usuario


class PrimeiroAcessoService:
    def __init__(
        self,
        usuario_repo: UsuarioRepository,
        usina_repo: UsinaRepository,
        residuo_repo: ResiduoRepository,
        auditoria_repo: AuditoriaRepository,
    ) -> None:
        self._usuario_repo = usuario_repo
        self._usina_repo = usina_repo
        self._residuo_repo = residuo_repo
        self._auditoria_repo = auditoria_repo

    @staticmethod
    def residuos_padrao() -> list[ResiduoPadraoResponse]:
        return [
            ResiduoPadraoResponse(
                nome=r.nome,
                categoria=r.categoria,
                percentual_carbono=r.percentual_carbono,
                percentual_nitrogenio=r.percentual_nitrogenio,
                teor_umidade_percentual=r.teor_umidade_percentual,
            )
            for r in CATALOGO_PADRAO
        ]

    async def configurar_usina(self, gestor: Usuario, dados: UsinaInicial) -> UsinaResponse:
        exigir_gestao(gestor.papel)
        # A ordem do primeiro acesso é fixa: senha antes da usina.
        if gestor.troca_de_senha_obrigatoria:
            raise ConfiguracaoPendente("troca_de_senha", "Troque a senha provisória primeiro.")
        if gestor.usina_id is not None or await self._usina_repo.obter_unica() is not None:
            raise RegraDeNegocioViolada("A usina desta instalação já está cadastrada.")

        por_nome = {r.nome: r for r in CATALOGO_PADRAO}
        desconhecidos = [nome for nome in dados.residuos_padrao if nome not in por_nome]
        if desconhecidos:
            raise RegraDeNegocioViolada(
                f"Resíduo(s) fora do catálogo padrão: {', '.join(desconhecidos)}."
            )

        usina = await self._usina_repo.adicionar(
            Usina(
                nome=dados.nome.strip(),
                cnpj=normalizar_cnpj(dados.cnpj) if dados.cnpj else None,
                endereco=dados.endereco,
                latitude=dados.latitude,
                longitude=dados.longitude,
                ativa=True,
            )
        )
        gestor.usina_id = usina.id
        await self._usuario_repo.atualizar(gestor)

        # dict.fromkeys: ignora nomes repetidos mantendo a ordem do catálogo escolhido.
        for nome in dict.fromkeys(dados.residuos_padrao):
            padrao = por_nome[nome]
            if await self._residuo_repo.obter_por_nome(padrao.nome) is not None:
                continue
            await self._residuo_repo.adicionar(
                Residuo(
                    nome=padrao.nome,
                    categoria=padrao.categoria,
                    percentual_carbono=padrao.percentual_carbono,
                    percentual_nitrogenio=padrao.percentual_nitrogenio,
                    teor_umidade_percentual=padrao.teor_umidade_percentual,
                    ativo=True,
                )
            )

        await registrar(
            self._auditoria_repo,
            gestor.id,
            AcaoAuditoria.CRIAR,
            "usina",
            usina.id,
            {
                "origem": "primeiro_acesso",
                "nome": usina.nome,
                "residuos_padrao": list(dict.fromkeys(dados.residuos_padrao)),
            },
        )
        return UsinaResponse.model_validate(usina)
