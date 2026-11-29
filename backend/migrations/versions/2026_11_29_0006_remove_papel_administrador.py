"""remove o papel administrador: ficam só gestor e operador

Revision ID: 0006_remove_papel_administrador
Revises: 0005_primeiro_acesso_e_lixeira
Create Date: 2026-11-29

Com uma usina por instalação, o administrador tinha as mesmas permissões do
gestor e nenhum caminho para ser criado. Quem estiver como administrador vira
gestor, e o valor sai do tipo ENUM.

O PostgreSQL não remove valor de ENUM, então o tipo é recriado: o antigo é
renomeado, o novo é criado sem o valor, a coluna é convertida e o antigo cai.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0006_remove_papel_administrador"
down_revision: str | None = "0005_primeiro_acesso_e_lixeira"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _recriar_tipo(valores: str) -> None:
    op.execute("ALTER TYPE papel_usuario RENAME TO papel_usuario_antigo;")
    op.execute(f"CREATE TYPE papel_usuario AS ENUM ({valores});")
    op.execute(
        "ALTER TABLE usuarios ALTER COLUMN papel TYPE papel_usuario "
        "USING papel::text::papel_usuario;"
    )
    op.execute("DROP TYPE papel_usuario_antigo;")


def upgrade() -> None:
    op.execute("UPDATE usuarios SET papel = 'gestor' WHERE papel = 'administrador';")
    _recriar_tipo("'gestor', 'operador'")


def downgrade() -> None:
    # Quem foi convertido continua gestor: não há como saber quem era administrador.
    _recriar_tipo("'administrador', 'gestor', 'operador'")
