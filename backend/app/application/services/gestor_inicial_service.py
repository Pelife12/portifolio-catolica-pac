"""Criação do gestor inicial, com o banco ainda vazio.

Resolve o "ovo e a galinha": cadastrar usuários exige um gestor logado, mas na
instalação nova não há ninguém. Se não existe nenhum usuário, cria um gestor com
e-mail e senha do .env (SERCO_GESTOR_EMAIL e SERCO_GESTOR_SENHA):

- a senha é provisória: a troca é obrigatória no primeiro login;
- ele nasce sem usina: o cadastro dela é o passo seguinte do primeiro acesso;
- com qualquer usuário já cadastrado, não faz nada, então reiniciar a API não
  recria nem altera ninguém.
"""

from dataclasses import dataclass

from app.application.ports.repositorios import AuditoriaRepository, UsuarioRepository
from app.application.ports.seguranca import HashDeSenha
from app.application.services.auditoria import registrar
from app.domain.exceptions import RegraDeNegocioViolada
from app.infrastructure.database.models.enums import AcaoAuditoria, PapelUsuario
from app.infrastructure.database.models.usuario import Usuario

TAMANHO_MINIMO_DA_SENHA = 8


@dataclass(frozen=True)
class ResultadoDoGestorInicial:
    criado: bool
    email: str | None = None


class GestorInicialService:
    def __init__(
        self,
        usuario_repo: UsuarioRepository,
        auditoria_repo: AuditoriaRepository,
        hash_de_senha: HashDeSenha,
    ) -> None:
        self._usuario_repo = usuario_repo
        self._auditoria_repo = auditoria_repo
        self._hash = hash_de_senha

    async def garantir(
        self, email: str | None, senha: str | None, nome: str
    ) -> ResultadoDoGestorInicial:
        if await self._usuario_repo.existe_algum():
            return ResultadoDoGestorInicial(criado=False)

        if not email or not senha:
            raise RegraDeNegocioViolada(
                "Banco sem usuários: defina SERCO_GESTOR_EMAIL e SERCO_GESTOR_SENHA no .env "
                "para criar o gestor inicial."
            )
        if len(senha) < TAMANHO_MINIMO_DA_SENHA:
            raise RegraDeNegocioViolada(
                f"SERCO_GESTOR_SENHA precisa de ao menos {TAMANHO_MINIMO_DA_SENHA} caracteres."
            )

        gestor = await self._usuario_repo.adicionar(
            Usuario(
                usina_id=None,
                nome=nome,
                email=email.strip().lower(),
                senha_hash=self._hash.gerar_hash(senha),
                papel=PapelUsuario.GESTOR,
                ativo=True,
                troca_de_senha_obrigatoria=True,
            )
        )
        await registrar(
            self._auditoria_repo,
            None,
            AcaoAuditoria.CRIAR,
            "usuario",
            gestor.id,
            {"origem": "gestor_inicial", "email": gestor.email},
        )
        return ResultadoDoGestorInicial(criado=True, email=gestor.email)
