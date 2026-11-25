"""Casos de uso da Usina: consulta e edição da usina da instalação.

O cadastro acontece uma única vez, no primeiro acesso (PrimeiroAcessoService);
não há exclusão. Aqui ficam a leitura, para todos, e a edição, para a gestão.
"""

from app.application.dto.usina import UsinaAtualizar, UsinaResponse
from app.application.permissoes import exigir_gestao
from app.application.ports.repositorios import AuditoriaRepository, UsinaRepository
from app.application.services.auditoria import registrar, valores_auditaveis
from app.domain.exceptions import RecursoNaoEncontrado
from app.domain.services.cnpj import normalizar_cnpj
from app.infrastructure.database.models.enums import AcaoAuditoria
from app.infrastructure.database.models.usina import Usina
from app.infrastructure.database.models.usuario import Usuario


class UsinaService:
    def __init__(
        self, usina_repo: UsinaRepository, auditoria_repo: AuditoriaRepository
    ) -> None:
        self._repo = usina_repo
        self._auditoria_repo = auditoria_repo

    async def obter(self) -> UsinaResponse:
        return UsinaResponse.model_validate(await self._obter_ou_falhar())

    async def atualizar(self, dados: UsinaAtualizar, por: Usuario) -> UsinaResponse:
        exigir_gestao(por.papel)
        usina = await self._obter_ou_falhar()
        alteracoes = dados.model_dump(exclude_unset=True)
        if alteracoes.get("cnpj"):
            alteracoes["cnpj"] = normalizar_cnpj(alteracoes["cnpj"])

        antes = {campo: getattr(usina, campo) for campo in alteracoes}
        for campo, valor in alteracoes.items():
            setattr(usina, campo, valor)
        usina = await self._repo.atualizar(usina)

        await registrar(
            self._auditoria_repo,
            por.id,
            AcaoAuditoria.ATUALIZAR,
            "usina",
            usina.id,
            {"antes": valores_auditaveis(antes), "depois": valores_auditaveis(alteracoes)},
        )
        return UsinaResponse.model_validate(usina)

    async def _obter_ou_falhar(self) -> Usina:
        usina = await self._repo.obter_unica()
        if usina is None:
            raise RecursoNaoEncontrado("A usina ainda não foi cadastrada.")
        return usina
