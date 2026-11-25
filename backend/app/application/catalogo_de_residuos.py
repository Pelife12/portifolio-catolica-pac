"""Catálogo de resíduos padrão, oferecido no primeiro acesso do gestor.

Não é dado pré-cadastrado: o banco nasce sem resíduos. No cadastro da usina o
gestor vê esta lista, marca os que a usina usa (todos vêm marcados) e só esses
são gravados. Dali em diante o catálogo é da usina: editar, desativar, excluir
e adicionar novos.

Valores agronômicos aproximados (carbono e nitrogênio em base seca, umidade
típica), de referência na literatura de compostagem. O ideal é a usina
substituí-los pelos números das análises dos próprios resíduos.
"""

from dataclasses import dataclass
from decimal import Decimal

from app.infrastructure.database.models.enums import CategoriaResiduo


@dataclass(frozen=True)
class ResiduoPadrao:
    nome: str
    categoria: CategoriaResiduo
    percentual_carbono: Decimal
    percentual_nitrogenio: Decimal
    teor_umidade_percentual: Decimal


def _r(nome: str, categoria: CategoriaResiduo, c: str, n: str, u: str) -> ResiduoPadrao:
    return ResiduoPadrao(nome, categoria, Decimal(c), Decimal(n), Decimal(u))


_N = CategoriaResiduo.RICO_EM_NITROGENIO
_C = CategoriaResiduo.RICO_EM_CARBONO

CATALOGO_PADRAO: tuple[ResiduoPadrao, ...] = (
    _r("Esterco bovino", _N, "30", "1.7", "75"),
    _r("Cama de frango", _N, "30", "3.0", "40"),
    _r("Restos de hortaliças", _N, "45", "2.5", "80"),
    _r("Grama verde (poda)", _N, "40", "3.0", "80"),
    _r("Borra de café", _N, "50", "2.0", "55"),
    _r("Serragem", _C, "50", "0.1", "20"),
    _r("Folhas secas", _C, "45", "0.9", "15"),
    _r("Palha de arroz", _C, "45", "1.0", "12"),
    _r("Maravalha de madeira", _C, "50", "0.2", "18"),
    _r("Papelão picado", _C, "45", "0.2", "10"),
)
