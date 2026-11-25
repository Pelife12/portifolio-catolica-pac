"""Testes do primeiro acesso: gestor inicial, troca de senha e cadastro da usina."""

from decimal import Decimal

import pytest

from app.application.catalogo_de_residuos import CATALOGO_PADRAO
from app.application.dto.usina import UsinaInicial
from app.application.dto.usuario import TrocarSenha
from app.application.services.conta_service import ContaService
from app.application.services.gestor_inicial_service import GestorInicialService
from app.application.services.primeiro_acesso_service import PrimeiroAcessoService
from app.domain.exceptions import AcessoNegado, ConfiguracaoPendente, RegraDeNegocioViolada
from app.infrastructure.database.models.enums import PapelUsuario
from app.infrastructure.database.models.usina import Usina
from tests.dubles import (
    AuditoriaEmMemoria,
    HashFalso,
    ResiduoRepoMemoria,
    UsinaRepoMemoria,
    UsuarioRepoMemoria,
    novo_usuario,
)

CNPJ_VALIDO = "11.222.333/0001-81"


# ----------------------------------------------------------- gestor inicial
async def test_cria_gestor_inicial_com_banco_vazio():
    usuarios = UsuarioRepoMemoria()
    auditoria = AuditoriaEmMemoria()
    servico = GestorInicialService(usuarios, auditoria, HashFalso())

    resultado = await servico.garantir("Gestor@Usina.com.br", "senha-provisoria", "Gestor")

    assert resultado.criado
    (gestor,) = usuarios.itens.values()
    assert gestor.email == "gestor@usina.com.br"
    assert gestor.papel is PapelUsuario.GESTOR
    assert gestor.usina_id is None
    assert gestor.troca_de_senha_obrigatoria is True
    assert len(auditoria.registros) == 1


async def test_gestor_inicial_nao_faz_nada_se_ja_existe_usuario():
    usuarios = UsuarioRepoMemoria([novo_usuario()])
    servico = GestorInicialService(usuarios, AuditoriaEmMemoria(), HashFalso())

    resultado = await servico.garantir("outro@usina.com.br", "senha-provisoria", "Gestor")

    assert not resultado.criado
    assert len(usuarios.itens) == 1


@pytest.mark.parametrize(
    ("email", "senha"), [(None, "senha-provisoria"), ("g@u.com.br", None), ("", "")]
)
async def test_gestor_inicial_exige_email_e_senha_no_env(email, senha):
    servico = GestorInicialService(UsuarioRepoMemoria(), AuditoriaEmMemoria(), HashFalso())

    with pytest.raises(RegraDeNegocioViolada, match="SERCO_GESTOR"):
        await servico.garantir(email, senha, "Gestor")


async def test_gestor_inicial_recusa_senha_curta():
    servico = GestorInicialService(UsuarioRepoMemoria(), AuditoriaEmMemoria(), HashFalso())

    with pytest.raises(RegraDeNegocioViolada, match="8 caracteres"):
        await servico.garantir("g@usina.com.br", "curta", "Gestor")


# ------------------------------------------------------------ troca de senha
async def test_troca_de_senha_libera_o_usuario():
    gestor = novo_usuario(troca=True, senha="provisoria-123")
    usuarios = UsuarioRepoMemoria([gestor])
    servico = ContaService(usuarios, AuditoriaEmMemoria(), HashFalso())

    await servico.trocar_senha(gestor, TrocarSenha(nova_senha="nova-senha-forte"))

    assert gestor.troca_de_senha_obrigatoria is False
    assert gestor.senha_hash == "hash:nova-senha-forte"


async def test_nova_senha_precisa_ser_diferente():
    gestor = novo_usuario(senha="provisoria-123")
    servico = ContaService(UsuarioRepoMemoria([gestor]), AuditoriaEmMemoria(), HashFalso())

    with pytest.raises(RegraDeNegocioViolada, match="diferente"):
        await servico.trocar_senha(gestor, TrocarSenha(nova_senha="provisoria-123"))


# ---------------------------------------------------------- cadastro da usina
def _servico_de_usina(gestor, usinas=None, residuos=None):
    usuarios = UsuarioRepoMemoria([gestor])
    usinas = usinas or UsinaRepoMemoria()
    residuos = residuos or ResiduoRepoMemoria()
    auditoria = AuditoriaEmMemoria()
    servico = PrimeiroAcessoService(usuarios, usinas, residuos, auditoria)
    return servico, usinas, residuos, auditoria


async def test_cadastro_da_usina_vincula_o_gestor_e_grava_os_residuos_escolhidos():
    gestor = novo_usuario()
    servico, usinas, residuos, auditoria = _servico_de_usina(gestor)

    usina = await servico.configurar_usina(
        gestor,
        UsinaInicial(
            nome="  Usina Vale Verde  ",
            cnpj=CNPJ_VALIDO,
            latitude=Decimal("-26.48"),
            longitude=Decimal("-49.06"),
            residuos_padrao=["Serragem", "Esterco bovino", "Serragem"],
        ),
    )

    assert usina.nome == "Usina Vale Verde"
    assert usina.cnpj == "11222333000181"
    assert gestor.usina_id == usina.id
    assert sorted(r.nome for r in residuos.itens.values()) == ["Esterco bovino", "Serragem"]
    assert auditoria.registros[0].entidade == "usina"


async def test_catalogo_padrao_oferecido_no_primeiro_acesso():
    nomes = [r.nome for r in PrimeiroAcessoService.residuos_padrao()]

    assert nomes == [r.nome for r in CATALOGO_PADRAO]


async def test_usina_exige_senha_trocada_antes():
    gestor = novo_usuario(troca=True)
    servico, *_ = _servico_de_usina(gestor)

    with pytest.raises(ConfiguracaoPendente) as erro:
        await servico.configurar_usina(gestor, UsinaInicial(nome="Usina"))
    assert erro.value.pendencia == "troca_de_senha"


async def test_operador_nao_cadastra_usina():
    operador = novo_usuario(PapelUsuario.OPERADOR)
    servico, *_ = _servico_de_usina(operador)

    with pytest.raises(AcessoNegado):
        await servico.configurar_usina(operador, UsinaInicial(nome="Usina"))


async def test_instalacao_aceita_uma_usina_so():
    gestor = novo_usuario()
    servico, *_ = _servico_de_usina(gestor, usinas=UsinaRepoMemoria([Usina(nome="Existente")]))

    with pytest.raises(RegraDeNegocioViolada, match="já está cadastrada"):
        await servico.configurar_usina(gestor, UsinaInicial(nome="Segunda"))


async def test_residuo_fora_do_catalogo_e_recusado_e_nada_e_gravado():
    gestor = novo_usuario()
    servico, usinas, *_ = _servico_de_usina(gestor)

    with pytest.raises(RegraDeNegocioViolada, match="fora do catálogo"):
        await servico.configurar_usina(
            gestor, UsinaInicial(nome="Usina", residuos_padrao=["Plutônio"])
        )
    assert usinas.itens == []


async def test_cnpj_invalido_e_recusado():
    gestor = novo_usuario()
    servico, *_ = _servico_de_usina(gestor)

    with pytest.raises(RegraDeNegocioViolada, match="CNPJ"):
        await servico.configurar_usina(
            gestor, UsinaInicial(nome="Usina", cnpj="11.111.111/1111-11")
        )
