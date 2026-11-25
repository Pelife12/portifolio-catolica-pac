"""Testes do ciclo de vida dos resíduos: ativo, inativo, lixeira e exclusão definitiva."""

import uuid
from decimal import Decimal

import pytest

from app.application.dto.residuo import ResiduoAtualizar, ResiduoCriar
from app.application.ports.repositorios import SituacaoDoResiduo
from app.application.services.residuo_service import ResiduoService
from app.domain.exceptions import AcessoNegado, EntidadeDuplicada, RegraDeNegocioViolada
from app.infrastructure.database.models.enums import AcaoAuditoria, CategoriaResiduo, PapelUsuario
from tests.dubles import AuditoriaEmMemoria, ResiduoRepoMemoria, novo_residuo, novo_usuario

USINA = uuid.uuid4()


def _cenario(*residuos):
    repo = ResiduoRepoMemoria(list(residuos))
    auditoria = AuditoriaEmMemoria()
    return (
        ResiduoService(repo, auditoria),
        repo,
        auditoria,
        novo_usuario(PapelUsuario.GESTOR, USINA),
    )


def _dados(nome="Bagaço de cana"):
    return ResiduoCriar(
        nome=nome,
        categoria=CategoriaResiduo.RICO_EM_CARBONO,
        percentual_carbono=Decimal("45"),
        percentual_nitrogenio=Decimal("0.5"),
        teor_umidade_percentual=Decimal("50"),
    )


async def test_gestor_cria_residuo_ativo_e_registra_na_auditoria():
    servico, _, auditoria, gestor = _cenario()

    criado = await servico.criar(_dados(), por=gestor)

    assert criado.situacao == "ativo"
    assert auditoria.registros[-1].acao is AcaoAuditoria.CRIAR


async def test_operador_nao_altera_o_catalogo():
    residuo = novo_residuo()
    servico, *_ = _cenario(residuo)
    operador = novo_usuario(PapelUsuario.OPERADOR, USINA)

    with pytest.raises(AcessoNegado):
        await servico.criar(_dados(), por=operador)
    with pytest.raises(AcessoNegado):
        await servico.desativar(residuo.id, por=operador)


async def test_desativar_e_reativar():
    residuo = novo_residuo()
    servico, *_, gestor = _cenario(residuo)

    assert (await servico.desativar(residuo.id, por=gestor)).situacao == "inativo"
    assert (await servico.reativar(residuo.id, por=gestor)).situacao == "ativo"
    with pytest.raises(RegraDeNegocioViolada, match="já está ativo"):
        await servico.reativar(residuo.id, por=gestor)


async def test_restaurar_da_lixeira_volta_ao_estado_anterior():
    inativo = novo_residuo("Palha", ativo=False)
    ativo = novo_residuo("Serragem")
    servico, *_, gestor = _cenario(inativo, ativo)

    for residuo in (inativo, ativo):
        assert (await servico.mover_para_lixeira(residuo.id, por=gestor)).situacao == "lixeira"

    assert (await servico.restaurar(inativo.id, por=gestor)).situacao == "inativo"
    assert (await servico.restaurar(ativo.id, por=gestor)).situacao == "ativo"


async def test_exclusao_definitiva_so_a_partir_da_lixeira():
    residuo = novo_residuo()
    servico, repo, auditoria, gestor = _cenario(residuo)

    with pytest.raises(RegraDeNegocioViolada, match="lixeira"):
        await servico.excluir_definitivamente(residuo.id, por=gestor)

    await servico.mover_para_lixeira(residuo.id, por=gestor)
    await servico.excluir_definitivamente(residuo.id, por=gestor)

    assert residuo.id not in repo.itens
    assert auditoria.registros[-1].acao is AcaoAuditoria.REMOVER


async def test_na_lixeira_nao_edita_nem_ativa():
    residuo = novo_residuo(na_lixeira=True)
    servico, *_, gestor = _cenario(residuo)

    with pytest.raises(RegraDeNegocioViolada, match="Restaure"):
        await servico.atualizar(residuo.id, ResiduoAtualizar(nome="Outro"), por=gestor)
    with pytest.raises(RegraDeNegocioViolada, match="Restaure"):
        await servico.desativar(residuo.id, por=gestor)


async def test_nome_continua_reservado_enquanto_estiver_na_lixeira():
    servico, *_, gestor = _cenario(novo_residuo("Serragem", na_lixeira=True))

    with pytest.raises(EntidadeDuplicada, match="lixeira"):
        await servico.criar(_dados("Serragem"), por=gestor)


async def test_edicao_registra_antes_e_depois():
    residuo = novo_residuo()
    servico, _, auditoria, gestor = _cenario(residuo)

    editado = await servico.atualizar(
        residuo.id, ResiduoAtualizar(percentual_carbono=Decimal("48")), por=gestor
    )

    assert editado.percentual_carbono == Decimal("48")
    registro = auditoria.registros[-1].dados
    assert registro["antes"] == {"percentual_carbono": "50"}
    assert registro["depois"] == {"percentual_carbono": "48"}


async def test_listagem_por_situacao():
    servico, *_ = _cenario(
        novo_residuo("A"), novo_residuo("B", ativo=False), novo_residuo("C", na_lixeira=True)
    )

    async def nomes(situacao):
        return [r.nome for r in await servico.listar(situacao, 100, 0)]

    assert await nomes(SituacaoDoResiduo.ATIVOS) == ["A"]
    assert await nomes(SituacaoDoResiduo.INATIVOS) == ["B"]
    assert await nomes(SituacaoDoResiduo.LIXEIRA) == ["C"]
    assert await nomes(SituacaoDoResiduo.TODOS) == ["A", "B"]
