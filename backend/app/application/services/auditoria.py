"""Registro na trilha de auditoria (RNF01) das ações de gestão.

Toda criação, edição, mudança de estado e redefinição de senha feita pelos
serviços de gestão passa por aqui, com quem fez e o que mudou. Senhas nunca
entram nos dados registrados.
"""

from uuid import UUID

from app.application.ports.repositorios import AuditoriaRepository
from app.infrastructure.database.models.audit_log import AuditLog
from app.infrastructure.database.models.enums import AcaoAuditoria


async def registrar(
    repo: AuditoriaRepository,
    usuario_id: UUID | None,
    acao: AcaoAuditoria,
    entidade: str,
    entidade_id: UUID | str,
    dados: dict | None = None,
) -> None:
    await repo.registrar(
        AuditLog(
            usuario_id=usuario_id,
            acao=acao,
            entidade=entidade,
            entidade_id=str(entidade_id),
            dados=dados,
        )
    )


def valores_auditaveis(alteracoes: dict) -> dict:
    """Converte para tipos que o JSONB aceita (Decimal, UUID e enums viram texto)."""
    convertido = {}
    for chave, valor in alteracoes.items():
        if hasattr(valor, "value"):
            valor = valor.value
        elif valor is not None and not isinstance(valor, (str, int, float, bool)):
            valor = str(valor)
        convertido[chave] = valor
    return convertido
