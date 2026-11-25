"""primeiro acesso, lixeira de resíduos e cópia do resíduo na composição

Revision ID: 0005_primeiro_acesso_e_lixeira
Revises: 0004_audit_log_imutavel
Create Date: 2026-11-12

- usuarios.usina_id passa a aceitar nulo: o gestor inicial nasce sem usina e a
  cadastra no primeiro acesso;
- usuarios.troca_de_senha_obrigatoria: senha provisória obriga a troca no login;
- residuos.excluido_em: lixeira (restaurável) antes da exclusão definitiva;
- leira_residuos ganha a cópia dos valores do resíduo (nome, categoria, C, N,
  umidade), preenchida a partir dos resíduos atuais para as leiras existentes,
  e o vínculo passa a ON DELETE SET NULL: excluir um resíduo de vez não apaga
  nem altera o histórico das leiras.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0005_primeiro_acesso_e_lixeira"
down_revision: str | None = "0004_audit_log_imutavel"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_CATEGORIA = postgresql.ENUM(name="categoria_residuo", create_type=False)
_COLUNAS_DA_COPIA = (
    ("residuo_nome", sa.String(length=150)),
    ("residuo_categoria", _CATEGORIA),
    ("percentual_carbono", sa.Numeric(precision=5, scale=2)),
    ("percentual_nitrogenio", sa.Numeric(precision=5, scale=2)),
    ("teor_umidade_percentual", sa.Numeric(precision=5, scale=2)),
)


def upgrade() -> None:
    # Usuários
    op.alter_column("usuarios", "usina_id", existing_type=sa.UUID(), nullable=True)
    op.add_column(
        "usuarios",
        sa.Column(
            "troca_de_senha_obrigatoria",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )

    # Resíduos: lixeira
    op.add_column("residuos", sa.Column("excluido_em", sa.DateTime(timezone=True)))

    # Composição: colunas da cópia entram vazias, são preenchidas com os valores
    # atuais de cada resíduo e só então passam a ser obrigatórias.
    for nome, tipo in _COLUNAS_DA_COPIA:
        op.add_column("leira_residuos", sa.Column(nome, tipo, nullable=True))
    op.execute(
        """
        UPDATE leira_residuos AS lr
           SET residuo_nome = r.nome,
               residuo_categoria = r.categoria,
               percentual_carbono = r.percentual_carbono,
               percentual_nitrogenio = r.percentual_nitrogenio,
               teor_umidade_percentual = r.teor_umidade_percentual
          FROM residuos AS r
         WHERE r.id = lr.residuo_id
        """
    )
    for nome, tipo in _COLUNAS_DA_COPIA:
        op.alter_column("leira_residuos", nome, existing_type=tipo, nullable=False)

    op.alter_column("leira_residuos", "residuo_id", existing_type=sa.UUID(), nullable=True)
    op.drop_constraint(
        "fk_leira_residuos_residuo_id_residuos", "leira_residuos", type_="foreignkey"
    )
    op.create_foreign_key(
        "fk_leira_residuos_residuo_id_residuos",
        "leira_residuos",
        "residuos",
        ["residuo_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    # Itens cujo resíduo foi excluído de vez não têm como voltar ao vínculo obrigatório.
    op.execute("DELETE FROM leira_residuos WHERE residuo_id IS NULL")
    op.drop_constraint(
        "fk_leira_residuos_residuo_id_residuos", "leira_residuos", type_="foreignkey"
    )
    op.create_foreign_key(
        "fk_leira_residuos_residuo_id_residuos",
        "leira_residuos",
        "residuos",
        ["residuo_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.alter_column("leira_residuos", "residuo_id", existing_type=sa.UUID(), nullable=False)
    for nome, _tipo in reversed(_COLUNAS_DA_COPIA):
        op.drop_column("leira_residuos", nome)

    op.drop_column("residuos", "excluido_em")

    # Usuários sem usina (gestor inicial ainda no primeiro acesso) não cabem no
    # schema anterior: o downgrade falha de propósito em vez de apagá-los.
    op.drop_column("usuarios", "troca_de_senha_obrigatoria")
    op.alter_column("usuarios", "usina_id", existing_type=sa.UUID(), nullable=False)
