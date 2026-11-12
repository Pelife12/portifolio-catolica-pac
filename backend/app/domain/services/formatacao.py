"""Formatação de números nas mensagens do domínio (alertas e laudo).

As mensagens são lidas pelo operador e vão para o laudo impresso: usam vírgula
decimal e não carregam zeros sobrando (57,5 °C · 55 °C · 40 h), como na tela.
"""

from decimal import Decimal


def numero_br(valor: Decimal | int | float) -> str:
    decimal = valor if isinstance(valor, Decimal) else Decimal(str(valor))
    texto = f"{decimal.normalize():f}"
    return texto.replace(".", ",")
