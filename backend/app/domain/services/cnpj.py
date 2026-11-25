"""Validação de CNPJ (regra pura, sem dependências).

Aceita o número com ou sem máscara e devolve só os 14 dígitos, para gravar sempre
no mesmo formato. Confere os dois dígitos verificadores pelo algoritmo da
Receita Federal e recusa sequências repetidas (00.000.000/0000-00 etc.), que
passam no cálculo mas não existem.
"""

from app.domain.exceptions import RegraDeNegocioViolada

_PESOS_PRIMEIRO = (5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2)
_PESOS_SEGUNDO = (6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2)


def _digito(numeros: str, pesos: tuple[int, ...]) -> str:
    resto = sum(int(n) * p for n, p in zip(numeros, pesos, strict=True)) % 11
    return "0" if resto < 2 else str(11 - resto)


def normalizar_cnpj(valor: str) -> str:
    """Devolve os 14 dígitos do CNPJ ou lança RegraDeNegocioViolada."""
    digitos = "".join(c for c in valor if c.isdigit())
    if len(digitos) != 14 or len(set(digitos)) == 1:
        raise RegraDeNegocioViolada("CNPJ inválido.")
    if _digito(digitos[:12], _PESOS_PRIMEIRO) != digitos[12]:
        raise RegraDeNegocioViolada("CNPJ inválido.")
    if _digito(digitos[:13], _PESOS_SEGUNDO) != digitos[13]:
        raise RegraDeNegocioViolada("CNPJ inválido.")
    return digitos
