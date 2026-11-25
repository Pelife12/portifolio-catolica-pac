"""Dublês em memória dos repositórios de gestão (usuários, usina, resíduos e auditoria).

Implementam as portas de verdade, então os serviços são testados sem banco e
com as mesmas regras de filtro que o repositório SQLAlchemy aplica.
"""

import uuid
from datetime import UTC, datetime
from decimal import Decimal

from app.application.permissoes import PAPEIS_DE_GESTAO
from app.application.ports.repositorios import (
    AuditoriaRepository,
    ResiduoRepository,
    SituacaoDoResiduo,
    UsinaRepository,
    UsuarioRepository,
)
from app.infrastructure.database.models.enums import CategoriaResiduo, PapelUsuario
from app.infrastructure.database.models.residuo import Residuo
from app.infrastructure.database.models.usina import Usina
from app.infrastructure.database.models.usuario import Usuario


def _carimbar(entidade) -> None:
    """Simula o que o banco preenche no flush: id e carimbos de tempo."""
    if getattr(entidade, "id", None) is None:
        entidade.id = uuid.uuid4()
    agora = datetime.now(UTC)
    if hasattr(entidade, "criado_em") and entidade.criado_em is None:
        entidade.criado_em = agora
    if hasattr(entidade, "atualizado_em"):
        entidade.atualizado_em = agora


class HashFalso:
    """Hash legível nos testes: 'hash:<senha>'."""

    def gerar_hash(self, senha: str) -> str:
        return f"hash:{senha}"

    def verificar(self, senha: str, senha_hash: str) -> bool:
        return senha_hash == f"hash:{senha}"


class AuditoriaEmMemoria(AuditoriaRepository):
    def __init__(self) -> None:
        self.registros = []

    async def registrar(self, registro):
        self.registros.append(registro)
        return registro


class UsuarioRepoMemoria(UsuarioRepository):
    def __init__(self, usuarios: list[Usuario] | None = None) -> None:
        self.itens: dict[uuid.UUID, Usuario] = {}
        for usuario in usuarios or []:
            _carimbar(usuario)
            self.itens[usuario.id] = usuario

    async def adicionar(self, usuario):
        _carimbar(usuario)
        self.itens[usuario.id] = usuario
        return usuario

    async def obter_por_id(self, usuario_id):
        return self.itens.get(usuario_id)

    async def obter_por_email(self, email):
        return next((u for u in self.itens.values() if u.email == email), None)

    async def listar(self, usina_id, limite, deslocamento):
        return [u for u in self.itens.values() if u.usina_id == usina_id]

    async def atualizar(self, usuario):
        _carimbar(usuario)
        return usuario

    async def remover(self, usuario):
        self.itens.pop(usuario.id, None)

    async def existe_algum(self):
        return bool(self.itens)

    async def contar_gestores_ativos(self, usina_id):
        return sum(
            1
            for u in self.itens.values()
            if u.usina_id == usina_id and u.ativo and u.papel in PAPEIS_DE_GESTAO
        )


class UsinaRepoMemoria(UsinaRepository):
    def __init__(self, usinas: list[Usina] | None = None) -> None:
        self.itens: list[Usina] = []
        for usina in usinas or []:
            _carimbar(usina)
            self.itens.append(usina)

    async def adicionar(self, usina):
        _carimbar(usina)
        self.itens.append(usina)
        return usina

    async def obter_por_id(self, usina_id):
        return next((u for u in self.itens if u.id == usina_id), None)

    async def listar(self, limite, deslocamento):
        return self.itens[deslocamento : deslocamento + limite]

    async def atualizar(self, usina):
        _carimbar(usina)
        return usina

    async def remover(self, usina):
        self.itens.remove(usina)

    async def obter_unica(self):
        return self.itens[0] if self.itens else None


class ResiduoRepoMemoria(ResiduoRepository):
    def __init__(self, residuos: list[Residuo] | None = None) -> None:
        self.itens: dict[uuid.UUID, Residuo] = {}
        for residuo in residuos or []:
            _carimbar(residuo)
            self.itens[residuo.id] = residuo

    async def adicionar(self, residuo):
        _carimbar(residuo)
        self.itens[residuo.id] = residuo
        return residuo

    async def obter_por_id(self, residuo_id):
        return self.itens.get(residuo_id)

    async def obter_por_ids(self, ids):
        return [self.itens[i] for i in ids if i in self.itens]

    async def obter_por_nome(self, nome):
        return next((r for r in self.itens.values() if r.nome == nome), None)

    async def listar(self, situacao, limite, deslocamento):
        def entra(r: Residuo) -> bool:
            if situacao is SituacaoDoResiduo.LIXEIRA:
                return r.excluido_em is not None
            if r.excluido_em is not None:
                return False
            if situacao is SituacaoDoResiduo.ATIVOS:
                return r.ativo
            if situacao is SituacaoDoResiduo.INATIVOS:
                return not r.ativo
            return True

        return sorted((r for r in self.itens.values() if entra(r)), key=lambda r: r.nome)

    async def atualizar(self, residuo):
        _carimbar(residuo)
        return residuo

    async def remover(self, residuo):
        self.itens.pop(residuo.id, None)


def novo_usuario(
    papel: PapelUsuario = PapelUsuario.GESTOR,
    usina_id: uuid.UUID | None = None,
    *,
    email: str | None = None,
    ativo: bool = True,
    troca: bool = False,
    senha: str = "senha-atual-123",
) -> Usuario:
    return Usuario(
        id=uuid.uuid4(),
        usina_id=usina_id,
        nome=f"{papel.value.title()} de teste",
        email=email or f"{uuid.uuid4().hex[:8]}@usina.com.br",
        senha_hash=f"hash:{senha}",
        papel=papel,
        ativo=ativo,
        troca_de_senha_obrigatoria=troca,
    )


def novo_residuo(
    nome: str = "Serragem", *, ativo: bool = True, na_lixeira: bool = False
) -> Residuo:
    return Residuo(
        id=uuid.uuid4(),
        nome=nome,
        categoria=CategoriaResiduo.RICO_EM_CARBONO,
        percentual_carbono=Decimal("50"),
        percentual_nitrogenio=Decimal("0.1"),
        teor_umidade_percentual=Decimal("20"),
        ativo=ativo,
        excluido_em=datetime.now(UTC) if na_lixeira else None,
    )
