"""Quem pode o quê no SERCO.

| Ação                                              | Operador | Gestor | Admin |
|---------------------------------------------------|----------|--------|-------|
| Leiras: cadastrar, editar, compor, aferir, alertas |    sim   |   sim  |  sim  |
| Emitir laudo PDF                                  |     -    |   sim  |  sim  |
| Usuários, resíduos e dados da usina               |     -    |   sim  |  sim  |
| Criar ou promover administrador                   |     -    |    -   |  sim  |

O operador é quem está no pátio: faz tudo o que diz respeito às leiras, menos o
laudo, que sai assinado como responsável técnico.
"""

from app.domain.exceptions import AcessoNegado
from app.infrastructure.database.models.enums import PapelUsuario

PAPEIS_DE_GESTAO = frozenset({PapelUsuario.GESTOR, PapelUsuario.ADMINISTRADOR})


def eh_gestao(papel: PapelUsuario) -> bool:
    return papel in PAPEIS_DE_GESTAO


def exigir_gestao(papel: PapelUsuario) -> None:
    if not eh_gestao(papel):
        raise AcessoNegado("Ação restrita ao gestor da usina.")
