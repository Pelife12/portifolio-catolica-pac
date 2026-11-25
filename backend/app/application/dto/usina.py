"""DTOs da entidade Usina.

O SERCO atende uma única usina por instalação. Ela é cadastrada pelo gestor no
primeiro acesso (UsinaInicial) e depois só editada; não há exclusão.
"""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class UsinaInicial(BaseModel):
    nome: str = Field(min_length=1, max_length=150)
    # Com ou sem máscara: o serviço valida e grava só os 14 dígitos.
    cnpj: str | None = Field(default=None, max_length=18)
    endereco: str | None = Field(default=None, max_length=255)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    # Nomes do catálogo padrão que a usina usa (os demais não são gravados).
    residuos_padrao: list[str] = Field(default_factory=list)


class UsinaAtualizar(BaseModel):
    """Todos os campos opcionais: atualização parcial (PATCH)."""

    nome: str | None = Field(default=None, min_length=1, max_length=150)
    cnpj: str | None = Field(default=None, max_length=18)
    endereco: str | None = Field(default=None, max_length=255)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)


class UsinaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    nome: str
    cnpj: str | None
    endereco: str | None
    latitude: Decimal | None
    longitude: Decimal | None
    ativa: bool
    criado_em: datetime
    atualizado_em: datetime
