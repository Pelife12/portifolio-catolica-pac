"""Conta do próprio usuário: troca de senha.

Serve ao primeiro login (senha provisória do gestor inicial ou definida por um
gestor) e à troca voluntária pelo menu da conta.
"""

from app.application.dto.usuario import TrocarSenha
from app.application.ports.repositorios import AuditoriaRepository, UsuarioRepository
from app.application.ports.seguranca import HashDeSenha
from app.application.services.auditoria import registrar
from app.domain.exceptions import RegraDeNegocioViolada
from app.infrastructure.database.models.enums import AcaoAuditoria
from app.infrastructure.database.models.usuario import Usuario


class ContaService:
    def __init__(
        self,
        usuario_repo: UsuarioRepository,
        auditoria_repo: AuditoriaRepository,
        hash_de_senha: HashDeSenha,
    ) -> None:
        self._usuario_repo = usuario_repo
        self._auditoria_repo = auditoria_repo
        self._hash = hash_de_senha

    async def trocar_senha(self, usuario: Usuario, dados: TrocarSenha) -> None:
        # A sessão válida basta para trocar a própria senha; só não aceita repetir
        # a atual (no primeiro acesso, seria manter a provisória).
        # 422 e não 401: o app trata 401 como sessão expirada e deslogaria a pessoa.
        if self._hash.verificar(dados.nova_senha, usuario.senha_hash):
            raise RegraDeNegocioViolada("A nova senha precisa ser diferente da atual.")

        usuario.senha_hash = self._hash.gerar_hash(dados.nova_senha)
        usuario.troca_de_senha_obrigatoria = False
        await self._usuario_repo.atualizar(usuario)
        await registrar(
            self._auditoria_repo,
            usuario.id,
            AcaoAuditoria.ATUALIZAR,
            "usuario",
            usuario.id,
            {"operacao": "trocar_senha"},
        )
