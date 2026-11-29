"""Quem pode o quê no SERCO.

| Ação                                               | Operador | Gestor |
|----------------------------------------------------|----------|--------|
| Leiras: cadastrar, editar, compor, aferir, alertas |    sim   |   sim  |
| Emitir laudo PDF                                   |     -    |   sim  |
| Usuários, resíduos e dados da usina                |     -    |   sim  |

O operador é quem está no pátio: faz tudo o que diz respeito às leiras, menos o
laudo, que sai assinado como responsável técnico. Não há papel acima do gestor:
a instalação atende uma usina só, e o gestor é quem responde por ela.
"""

from app.domain.exceptions import AcessoNegado
from app.infrastructure.database.models.enums import PapelUsuario


def eh_gestao(papel: PapelUsuario) -> bool:
    return papel is PapelUsuario.GESTOR


def exigir_gestao(papel: PapelUsuario) -> None:
    if not eh_gestao(papel):
        raise AcessoNegado("Ação restrita ao gestor da usina.")
