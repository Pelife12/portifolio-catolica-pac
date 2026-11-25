"""DTOs da entidade Resíduo (base de conhecimento do traço)."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, computed_field

from app.infrastructure.database.models.enums import CategoriaResiduo

_PCT = {"ge": 0, "le": 100}


class ResiduoCriar(BaseModel):
    nome: str = Field(min_length=1, max_length=150)
    categoria: CategoriaResiduo
    percentual_carbono: Decimal = Field(**_PCT)
    percentual_nitrogenio: Decimal = Field(**_PCT)
    teor_umidade_percentual: Decimal = Field(**_PCT)


class ResiduoAtualizar(BaseModel):
    """Todos opcionais: atualização parcial (PATCH)."""

    nome: str | None = Field(default=None, min_length=1, max_length=150)
    categoria: CategoriaResiduo | None = None
    percentual_carbono: Decimal | None = Field(default=None, **_PCT)
    percentual_nitrogenio: Decimal | None = Field(default=None, **_PCT)
    teor_umidade_percentual: Decimal | None = Field(default=None, **_PCT)


class ResiduoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    nome: str
    categoria: CategoriaResiduo
    percentual_carbono: Decimal
    percentual_nitrogenio: Decimal
    teor_umidade_percentual: Decimal
    ativo: bool
    excluido_em: datetime | None
    criado_em: datetime
    atualizado_em: datetime

    @computed_field
    @property
    def situacao(self) -> str:
        """ativo, inativo ou lixeira: o estado que a tela de gestão mostra."""
        if self.excluido_em is not None:
            return "lixeira"
        return "ativo" if self.ativo else "inativo"


class ResiduoPadraoResponse(BaseModel):
    """Item do catálogo padrão oferecido no primeiro acesso."""

    nome: str
    categoria: CategoriaResiduo
    percentual_carbono: Decimal
    percentual_nitrogenio: Decimal
    teor_umidade_percentual: Decimal
