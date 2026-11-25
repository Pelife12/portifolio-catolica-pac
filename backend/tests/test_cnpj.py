"""Testes da validação de CNPJ."""

import pytest

from app.domain.exceptions import RegraDeNegocioViolada
from app.domain.services.cnpj import normalizar_cnpj


@pytest.mark.parametrize(
    ("entrada", "esperado"),
    [
        ("11.222.333/0001-81", "11222333000181"),
        ("11222333000181", "11222333000181"),
        (" 11 222 333 0001 81 ", "11222333000181"),
    ],
)
def test_aceita_com_ou_sem_mascara(entrada, esperado):
    assert normalizar_cnpj(entrada) == esperado


@pytest.mark.parametrize(
    "entrada",
    [
        "11.222.333/0001-80",  # segundo dígito errado
        "11.222.333/0001-91",  # primeiro dígito errado
        "00.000.000/0000-00",  # sequência repetida passa no cálculo, mas não existe
        "1122233300018",  # 13 dígitos
        "",
    ],
)
def test_recusa_cnpj_invalido(entrada):
    with pytest.raises(RegraDeNegocioViolada, match="CNPJ"):
        normalizar_cnpj(entrada)
