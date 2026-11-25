"""Testes da gestão de usuários: senha provisória, papéis e o último gestor."""

import uuid

import pytest

from app.application.dto.usuario import RedefinirSenha, UsuarioAtualizar, UsuarioCriar
from app.application.services.usuario_service import UsuarioService
from app.domain.exceptions import (
    AcessoNegado,
    EntidadeDuplicada,
    RecursoNaoEncontrado,
    RegraDeNegocioViolada,
)
from app.infrastructure.database.models.enums import PapelUsuario
from tests.dubles import AuditoriaEmMemoria, HashFalso, UsuarioRepoMemoria, novo_usuario

USINA = uuid.uuid4()


def _cenario(*outros):
    gestor = novo_usuario(PapelUsuario.GESTOR, USINA)
    usuarios = UsuarioRepoMemoria([gestor, *outros])
    auditoria = AuditoriaEmMemoria()
    return UsuarioService(usuarios, auditoria, HashFalso()), gestor, usuarios, auditoria


def _novo(papel=PapelUsuario.OPERADOR, email="maria@usina.com.br"):
    return UsuarioCriar(
        nome="Maria Silva", email=email, senha_provisoria="provisoria-1", papel=papel
    )


async def test_gestor_cria_usuario_na_propria_usina_com_troca_obrigatoria():
    servico, gestor, usuarios, auditoria = _cenario()

    criado = await servico.criar(_novo(email="Maria@Usina.com.br"), por=gestor)

    assert criado.usina_id == USINA
    assert criado.email == "maria@usina.com.br"
    assert criado.troca_de_senha_obrigatoria is True
    assert usuarios.itens[criado.id].senha_hash == "hash:provisoria-1"
    assert auditoria.registros[-1].dados["papel"] == "operador"


async def test_operador_nao_gerencia_usuarios():
    operador = novo_usuario(PapelUsuario.OPERADOR, USINA)
    servico, *_ = _cenario(operador)

    with pytest.raises(AcessoNegado):
        await servico.criar(_novo(), por=operador)


async def test_email_repetido_e_recusado():
    servico, gestor, *_ = _cenario(
        novo_usuario(PapelUsuario.OPERADOR, USINA, email="maria@usina.com.br")
    )

    with pytest.raises(EntidadeDuplicada):
        await servico.criar(_novo(), por=gestor)


async def test_so_administrador_cria_administrador():
    servico, gestor, *_ = _cenario()

    with pytest.raises(AcessoNegado, match="administrador"):
        await servico.criar(_novo(PapelUsuario.ADMINISTRADOR), por=gestor)


async def test_gestor_nao_muda_o_proprio_papel_nem_se_desativa():
    servico, gestor, *_ = _cenario(novo_usuario(PapelUsuario.GESTOR, USINA))

    for alteracao in (UsuarioAtualizar(papel=PapelUsuario.OPERADOR), UsuarioAtualizar(ativo=False)):
        with pytest.raises(RegraDeNegocioViolada, match="próprio papel"):
            await servico.atualizar(gestor.id, alteracao, por=gestor)


async def test_rebaixar_outro_gestor_e_permitido():
    outro_gestor = novo_usuario(PapelUsuario.GESTOR, USINA)
    servico, gestor, *_ = _cenario(outro_gestor)

    resposta = await servico.atualizar(
        outro_gestor.id, UsuarioAtualizar(papel=PapelUsuario.OPERADOR), por=gestor
    )

    assert resposta.papel is PapelUsuario.OPERADOR


async def test_desativar_o_unico_gestor_e_bloqueado():
    # Pela API a regra é defesa em profundidade: quem executa já é um gestor ativo
    # e ninguém altera a si mesmo. Aqui ela é exercitada diretamente.
    servico, gestor, usuarios, _ = _cenario()
    admin_inativo = novo_usuario(PapelUsuario.ADMINISTRADOR, USINA, ativo=False)
    usuarios.itens[admin_inativo.id] = admin_inativo

    with pytest.raises(RegraDeNegocioViolada, match="ao menos um gestor"):
        await servico._garantir_gestor_restante(gestor, {"papel": PapelUsuario.OPERADOR})


async def test_desativar_e_reativar_operador():
    operador = novo_usuario(PapelUsuario.OPERADOR, USINA)
    servico, gestor, *_ = _cenario(operador)

    desativado = await servico.atualizar(operador.id, UsuarioAtualizar(ativo=False), por=gestor)
    reativado = await servico.atualizar(operador.id, UsuarioAtualizar(ativo=True), por=gestor)

    assert desativado.ativo is False
    assert reativado.ativo is True


async def test_redefinir_senha_obriga_nova_troca():
    operador = novo_usuario(PapelUsuario.OPERADOR, USINA)
    servico, gestor, _, auditoria = _cenario(operador)

    resposta = await servico.redefinir_senha(
        operador.id, RedefinirSenha(senha_provisoria="nova-provisoria"), por=gestor
    )

    assert resposta.troca_de_senha_obrigatoria is True
    assert operador.senha_hash == "hash:nova-provisoria"
    # Senha nunca vai para a auditoria.
    assert "nova-provisoria" not in str(auditoria.registros[-1].dados)


async def test_gestor_nao_redefine_a_propria_senha_por_aqui():
    servico, gestor, *_ = _cenario()

    with pytest.raises(RegraDeNegocioViolada, match="troca de senha da conta"):
        await servico.redefinir_senha(
            gestor.id, RedefinirSenha(senha_provisoria="x" * 8), por=gestor
        )


async def test_usuario_de_outra_usina_responde_como_inexistente():
    estranho = novo_usuario(PapelUsuario.OPERADOR, uuid.uuid4())
    servico, gestor, *_ = _cenario(estranho)

    with pytest.raises(RecursoNaoEncontrado):
        await servico.obter(estranho.id, por=gestor)


async def test_listagem_mostra_so_a_propria_usina():
    servico, gestor, *_ = _cenario(
        novo_usuario(PapelUsuario.OPERADOR, USINA),
        novo_usuario(PapelUsuario.OPERADOR, uuid.uuid4()),
    )

    lista = await servico.listar(gestor, 100, 0)

    assert {u.usina_id for u in lista} == {USINA}
    assert len(lista) == 2
