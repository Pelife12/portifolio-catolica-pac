"""Gestão de usuários da usina, feita pelo gestor.

Regras:
- todo usuário criado ou com senha redefinida recebe uma senha provisória e
  precisa trocá-la no próximo login;
- não há exclusão: quem registrou aferições continua na trilha de auditoria;
  o caminho é desativar (e reativar, se for o caso);
- ninguém muda o próprio papel nem se desativa (evita trancar a si mesmo);
- a usina nunca fica sem ao menos um gestor ativo;
- só administrador cria ou promove alguém a administrador.
"""

from uuid import UUID

from app.application.dto.usuario import (
    RedefinirSenha,
    UsuarioAtualizar,
    UsuarioCriar,
    UsuarioResponse,
)
from app.application.permissoes import PAPEIS_DE_GESTAO, exigir_gestao
from app.application.ports.repositorios import AuditoriaRepository, UsuarioRepository
from app.application.ports.seguranca import HashDeSenha
from app.application.services.auditoria import registrar, valores_auditaveis
from app.domain.exceptions import (
    AcessoNegado,
    EntidadeDuplicada,
    RecursoNaoEncontrado,
    RegraDeNegocioViolada,
)
from app.infrastructure.database.models.enums import AcaoAuditoria, PapelUsuario
from app.infrastructure.database.models.usuario import Usuario


class UsuarioService:
    def __init__(
        self,
        usuario_repo: UsuarioRepository,
        auditoria_repo: AuditoriaRepository,
        hash_de_senha: HashDeSenha,
    ) -> None:
        self._repo = usuario_repo
        self._auditoria_repo = auditoria_repo
        self._hash = hash_de_senha

    async def criar(self, dados: UsuarioCriar, por: Usuario) -> UsuarioResponse:
        exigir_gestao(por.papel)
        self._exigir_permissao_para_papel(dados.papel, por)
        email = dados.email.strip().lower()
        if await self._repo.obter_por_email(email) is not None:
            raise EntidadeDuplicada("Já existe um usuário com esse e-mail.")

        usuario = await self._repo.adicionar(
            Usuario(
                usina_id=por.usina_id,
                nome=dados.nome.strip(),
                email=email,
                senha_hash=self._hash.gerar_hash(dados.senha_provisoria),
                papel=dados.papel,
                ativo=True,
                troca_de_senha_obrigatoria=True,
            )
        )
        await registrar(
            self._auditoria_repo,
            por.id,
            AcaoAuditoria.CRIAR,
            "usuario",
            usuario.id,
            {"nome": usuario.nome, "email": usuario.email, "papel": usuario.papel.value},
        )
        return UsuarioResponse.model_validate(usuario)

    async def listar(self, por: Usuario, limite: int, deslocamento: int) -> list[UsuarioResponse]:
        exigir_gestao(por.papel)
        usuarios = await self._repo.listar(por.usina_id, limite, deslocamento)
        return [UsuarioResponse.model_validate(u) for u in usuarios]

    async def obter(self, usuario_id: UUID, por: Usuario) -> UsuarioResponse:
        exigir_gestao(por.papel)
        return UsuarioResponse.model_validate(await self._da_mesma_usina(usuario_id, por))

    async def atualizar(
        self, usuario_id: UUID, dados: UsuarioAtualizar, por: Usuario
    ) -> UsuarioResponse:
        exigir_gestao(por.papel)
        usuario = await self._da_mesma_usina(usuario_id, por)
        alteracoes = dados.model_dump(exclude_unset=True)

        if usuario.id == por.id and ("papel" in alteracoes or alteracoes.get("ativo") is False):
            raise RegraDeNegocioViolada(
                "Você não pode mudar o próprio papel nem se desativar. Peça a outro gestor."
            )
        if "papel" in alteracoes:
            self._exigir_permissao_para_papel(alteracoes["papel"], por)
            if usuario.papel is PapelUsuario.ADMINISTRADOR:
                self._exigir_permissao_para_papel(PapelUsuario.ADMINISTRADOR, por)
        if "email" in alteracoes:
            alteracoes["email"] = alteracoes["email"].strip().lower()
            if alteracoes["email"] != usuario.email and await self._repo.obter_por_email(
                alteracoes["email"]
            ):
                raise EntidadeDuplicada("Já existe um usuário com esse e-mail.")

        await self._garantir_gestor_restante(usuario, alteracoes)

        antes = {campo: getattr(usuario, campo) for campo in alteracoes}
        for campo, valor in alteracoes.items():
            setattr(usuario, campo, valor)
        usuario = await self._repo.atualizar(usuario)

        await registrar(
            self._auditoria_repo,
            por.id,
            AcaoAuditoria.ATUALIZAR,
            "usuario",
            usuario.id,
            {"antes": valores_auditaveis(antes), "depois": valores_auditaveis(alteracoes)},
        )
        return UsuarioResponse.model_validate(usuario)

    async def redefinir_senha(
        self, usuario_id: UUID, dados: RedefinirSenha, por: Usuario
    ) -> UsuarioResponse:
        exigir_gestao(por.papel)
        usuario = await self._da_mesma_usina(usuario_id, por)
        if usuario.id == por.id:
            raise RegraDeNegocioViolada("Para a sua própria senha, use a troca de senha da conta.")
        if usuario.papel is PapelUsuario.ADMINISTRADOR:
            self._exigir_permissao_para_papel(PapelUsuario.ADMINISTRADOR, por)

        usuario.senha_hash = self._hash.gerar_hash(dados.senha_provisoria)
        usuario.troca_de_senha_obrigatoria = True
        usuario = await self._repo.atualizar(usuario)
        await registrar(
            self._auditoria_repo,
            por.id,
            AcaoAuditoria.ATUALIZAR,
            "usuario",
            usuario.id,
            {"operacao": "redefinir_senha"},
        )
        return UsuarioResponse.model_validate(usuario)

    # ------------------------------------------------------------------
    async def _da_mesma_usina(self, usuario_id: UUID, por: Usuario) -> Usuario:
        usuario = await self._repo.obter_por_id(usuario_id)
        # Usuário de outra usina responde como inexistente: não confirma que ele existe.
        if usuario is None or usuario.usina_id != por.usina_id:
            raise RecursoNaoEncontrado("Usuário não encontrado.")
        return usuario

    @staticmethod
    def _exigir_permissao_para_papel(papel: PapelUsuario, por: Usuario) -> None:
        if papel is PapelUsuario.ADMINISTRADOR and por.papel is not PapelUsuario.ADMINISTRADOR:
            raise AcessoNegado("Só um administrador pode criar ou alterar administradores.")

    async def _garantir_gestor_restante(self, usuario: Usuario, alteracoes: dict) -> None:
        """Bloqueia a mudança que deixaria a usina sem nenhum gestor ativo."""
        hoje_gestor_ativo = usuario.ativo and usuario.papel in PAPEIS_DE_GESTAO
        continua_gestor_ativo = alteracoes.get("ativo", usuario.ativo) and (
            alteracoes.get("papel", usuario.papel) in PAPEIS_DE_GESTAO
        )
        if hoje_gestor_ativo and not continua_gestor_ativo:
            if await self._repo.contar_gestores_ativos(usuario.usina_id) <= 1:
                raise RegraDeNegocioViolada(
                    "A usina precisa de ao menos um gestor ativo. "
                    "Promova outra pessoa a gestor antes desta mudança."
                )
