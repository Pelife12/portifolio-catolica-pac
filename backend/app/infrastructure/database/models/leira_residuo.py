"""Composição da leira: a receita (traço) que liga leiras a resíduos e massas.

Tabela de associação com atributo próprio (massa_kg), por isso é um modelo
explícito e não apenas uma tabela secundária.

Cada item guarda a **cópia** dos valores do resíduo no momento da montagem
(nome, categoria, carbono, nitrogênio e umidade). Assim, corrigir um resíduo
depois, ou excluí-lo de vez, não reescreve o traço nem o laudo de leiras
antigas (auditoria, RNF01). O vínculo com o resíduo vira nulo se ele for
excluído definitivamente; a cópia continua contando a história.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

import sqlalchemy as sa
from sqlalchemy import DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.base import Base
from app.infrastructure.database.models.enums import CategoriaResiduo, tipo_enum
from app.infrastructure.database.models.mixins import UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.infrastructure.database.models.leira import Leira
    from app.infrastructure.database.models.residuo import Residuo


class LeiraResiduo(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "leira_residuos"

    leira_id: Mapped[uuid.UUID] = mapped_column(
        sa.ForeignKey("leiras.id", ondelete="CASCADE"), nullable=False, index=True
    )
    residuo_id: Mapped[uuid.UUID | None] = mapped_column(
        sa.ForeignKey("residuos.id", ondelete="SET NULL"), nullable=True, index=True
    )
    massa_kg: Mapped[float] = mapped_column(sa.Numeric(12, 3), nullable=False)

    # Cópia do resíduo no momento da montagem (ver docstring do módulo).
    residuo_nome: Mapped[str] = mapped_column(sa.String(150), nullable=False)
    residuo_categoria: Mapped[CategoriaResiduo] = mapped_column(
        tipo_enum(CategoriaResiduo, "categoria_residuo"), nullable=False
    )
    percentual_carbono: Mapped[float] = mapped_column(sa.Numeric(5, 2), nullable=False)
    percentual_nitrogenio: Mapped[float] = mapped_column(sa.Numeric(5, 2), nullable=False)
    teor_umidade_percentual: Mapped[float] = mapped_column(sa.Numeric(5, 2), nullable=False)

    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    leira: Mapped[Leira] = relationship(back_populates="composicao")
    residuo: Mapped[Residuo | None] = relationship()

    __table_args__ = (
        # Um resíduo não se repete na mesma leira: soma-se a massa em um único item.
        sa.UniqueConstraint("leira_id", "residuo_id", name="residuo_unico_por_leira"),
        sa.CheckConstraint("massa_kg > 0", name="massa_positiva"),
    )
