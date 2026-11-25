"""DTOs da entidade Usuário.

A senha entra apenas nos DTOs de criação, redefinição e troca (texto puro, sob
HTTPS) e nunca sai em nenhuma resposta: o hash não é exposto pela API.

Usuários são criados pelo gestor com uma **senha provisória**, que a pessoa
troca no primeiro login. Não há exclusão: quem já registrou aferições precisa
continuar na trilha de auditoria, então o caminho é desativar.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.infrastructure.database.models.enums import PapelUsuario

_SENHA = {"min_length": 8, "max_length": 128}


class UsuarioCriar(BaseModel):
    # A usina é sempre a do gestor que cria: a instalação atende uma usina só.
    nome: str = Field(min_length=1, max_length=150)
    email: EmailStr
    senha_provisoria: str = Field(**_SENHA)
    papel: PapelUsuario = PapelUsuario.OPERADOR


class UsuarioAtualizar(BaseModel):
    nome: str | None = Field(default=None, min_length=1, max_length=150)
    email: EmailStr | None = None
    papel: PapelUsuario | None = None
    ativo: bool | None = None


class RedefinirSenha(BaseModel):
    senha_provisoria: str = Field(**_SENHA)


class TrocarSenha(BaseModel):
    nova_senha: str = Field(**_SENHA)


class UsuarioResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    # Nulo só para o gestor inicial, antes de cadastrar a usina.
    usina_id: UUID | None
    nome: str
    email: EmailStr
    papel: PapelUsuario
    ativo: bool
    troca_de_senha_obrigatoria: bool
    criado_em: datetime
    atualizado_em: datetime
