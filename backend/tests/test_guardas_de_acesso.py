"""Testes dos guardas de acesso no nível HTTP.

O usuário autenticado é substituído por um dublê; os guardas recusam a
requisição antes de qualquer acesso ao banco, então não há banco nestes testes.
"""

import uuid

import pytest
from httpx import ASGITransport, AsyncClient

from app.api.deps import get_usuario_atual
from app.infrastructure.database.models.enums import PapelUsuario
from app.main import criar_app
from tests.dubles import novo_usuario


async def _requisitar(usuario, metodo: str, caminho: str, corpo: dict | None = None):
    app = criar_app()
    app.dependency_overrides[get_usuario_atual] = lambda: usuario
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://t") as cliente:
        return await cliente.request(metodo, f"/api/v1{caminho}", json=corpo)


@pytest.mark.parametrize(
    ("metodo", "caminho"),
    [("GET", "/leiras"), ("GET", "/residuos"), ("GET", "/usina"), ("GET", "/alertas")],
)
async def test_senha_provisoria_bloqueia_as_rotas_de_negocio(metodo, caminho):
    usuario = novo_usuario(PapelUsuario.OPERADOR, uuid.uuid4(), troca=True)

    resposta = await _requisitar(usuario, metodo, caminho)

    assert resposta.status_code == 403
    assert resposta.json() == {
        "erro": "ConfiguracaoPendente",
        "mensagem": "Troque a senha provisória para continuar.",
        "pendencia": "troca_de_senha",
    }


async def test_gestor_sem_usina_e_levado_ao_cadastro_da_usina():
    gestor = novo_usuario(PapelUsuario.GESTOR, None)

    resposta = await _requisitar(gestor, "GET", "/leiras")

    assert resposta.status_code == 403
    assert resposta.json()["pendencia"] == "usina"


@pytest.mark.parametrize(
    ("metodo", "caminho", "corpo"),
    [
        ("GET", "/usuarios", None),
        (
            "POST",
            "/usuarios",
            {"nome": "X", "email": "x@usina.com.br", "senha_provisoria": "12345678"},
        ),
        ("PATCH", "/usina", {"nome": "Outra"}),
        ("POST", f"/residuos/{uuid.uuid4()}/desativar", None),
        ("DELETE", f"/residuos/{uuid.uuid4()}", None),
    ],
)
async def test_operador_nao_acessa_a_gestao(metodo, caminho, corpo):
    operador = novo_usuario(PapelUsuario.OPERADOR, uuid.uuid4())

    resposta = await _requisitar(operador, metodo, caminho, corpo)

    assert resposta.status_code == 403
    assert resposta.json()["erro"] == "AcessoNegado"


async def test_troca_de_senha_e_permitida_com_senha_provisoria():
    """A rota que resolve a pendência não pode ser bloqueada por ela."""
    usuario = novo_usuario(PapelUsuario.GESTOR, None, troca=True)

    # Corpo inválido de propósito: prova que passou pelo guarda e chegou à validação.
    resposta = await _requisitar(usuario, "POST", "/auth/trocar-senha", {"nova_senha": "x"})

    assert resposta.status_code == 422
