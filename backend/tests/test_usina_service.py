"""Testes do serviço da usina: consulta e edição pela gestão."""

import pytest

from app.application.dto.usina import UsinaAtualizar
from app.application.services.usina_service import UsinaService
from app.domain.exceptions import AcessoNegado, RecursoNaoEncontrado, RegraDeNegocioViolada
from app.infrastructure.database.models.enums import PapelUsuario
from app.infrastructure.database.models.usina import Usina
from tests.dubles import AuditoriaEmMemoria, UsinaRepoMemoria, novo_usuario


def _cenario(com_usina: bool = True):
    usinas = UsinaRepoMemoria([Usina(nome="Vale Verde", ativa=True)] if com_usina else [])
    auditoria = AuditoriaEmMemoria()
    return UsinaService(usinas, auditoria), usinas, auditoria


async def test_obtem_a_usina_da_instalacao():
    servico, *_ = _cenario()

    assert (await servico.obter()).nome == "Vale Verde"


async def test_sem_usina_cadastrada_responde_404():
    servico, *_ = _cenario(com_usina=False)

    with pytest.raises(RecursoNaoEncontrado, match="ainda não foi cadastrada"):
        await servico.obter()


async def test_gestor_edita_e_cnpj_e_normalizado():
    servico, usinas, auditoria = _cenario()
    gestor = novo_usuario(PapelUsuario.GESTOR, usinas.itens[0].id)

    usina = await servico.atualizar(
        UsinaAtualizar(nome="Vale Verde II", cnpj="11.222.333/0001-81"), por=gestor
    )

    assert usina.nome == "Vale Verde II"
    assert usina.cnpj == "11222333000181"
    assert auditoria.registros[-1].dados["antes"]["nome"] == "Vale Verde"


async def test_operador_nao_edita_a_usina():
    servico, usinas, _ = _cenario()
    operador = novo_usuario(PapelUsuario.OPERADOR, usinas.itens[0].id)

    with pytest.raises(AcessoNegado):
        await servico.atualizar(UsinaAtualizar(nome="Outra"), por=operador)


async def test_cnpj_invalido_na_edicao():
    servico, usinas, _ = _cenario()
    gestor = novo_usuario(PapelUsuario.GESTOR, usinas.itens[0].id)

    with pytest.raises(RegraDeNegocioViolada, match="CNPJ"):
        await servico.atualizar(UsinaAtualizar(cnpj="12.345.678/0001-00"), por=gestor)
