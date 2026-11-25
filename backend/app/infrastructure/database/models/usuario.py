"""Usuário do sistema: operador de campo, gestor ou administrador."""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.infrastructure.database.base import Base
from app.infrastructure.database.models.enums import PapelUsuario, tipo_enum
from app.infrastructure.database.models.mixins import TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.infrastructure.database.models.usina import Usina


class Usuario(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "usuarios"

    # Vazio só para o gestor inicial, antes de cadastrar a usina no primeiro acesso.
    usina_id: Mapped[uuid.UUID | None] = mapped_column(
        sa.ForeignKey("usinas.id", ondelete="CASCADE"), nullable=True, index=True
    )
    nome: Mapped[str] = mapped_column(sa.String(150), nullable=False)
    email: Mapped[str] = mapped_column(sa.String(255), nullable=False, unique=True)
    # Hash da senha (nunca a senha em texto puro). Autenticação é da entrega de 27/08.
    senha_hash: Mapped[str] = mapped_column(sa.String(255), nullable=False)
    papel: Mapped[PapelUsuario] = mapped_column(
        tipo_enum(PapelUsuario, "papel_usuario"),
        nullable=False,
        default=PapelUsuario.OPERADOR,
    )
    ativo: Mapped[bool] = mapped_column(sa.Boolean, nullable=False, default=True)
    # Senha provisória (gestor inicial ou definida por um gestor): obriga a troca
    # no próximo login antes de liberar o sistema.
    troca_de_senha_obrigatoria: Mapped[bool] = mapped_column(
        sa.Boolean, nullable=False, default=False, server_default=sa.false()
    )

    usina: Mapped[Usina | None] = relationship(back_populates="usuarios")
