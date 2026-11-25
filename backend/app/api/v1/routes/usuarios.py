"""Rotas de gestão de usuários da usina (restritas à gestão).

Sem exclusão: quem registrou aferições continua na trilha de auditoria; para
tirar o acesso, desativa-se (PATCH com ativo = false).
"""

from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.deps import GestorDep, UsuarioServiceDep
from app.application.dto.usuario import (
    RedefinirSenha,
    UsuarioAtualizar,
    UsuarioCriar,
    UsuarioResponse,
)

router = APIRouter(prefix="/usuarios", tags=["Usuários"])


@router.post(
    "",
    response_model=UsuarioResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra usuário com senha provisória",
)
async def criar_usuario(
    dados: UsuarioCriar, servico: UsuarioServiceDep, gestor: GestorDep
) -> UsuarioResponse:
    return await servico.criar(dados, por=gestor)


@router.get("", response_model=list[UsuarioResponse])
async def listar_usuarios(
    servico: UsuarioServiceDep,
    gestor: GestorDep,
    limite: int = Query(default=100, ge=1, le=500),
    deslocamento: int = Query(default=0, ge=0),
) -> list[UsuarioResponse]:
    return await servico.listar(gestor, limite, deslocamento)


@router.get("/{usuario_id}", response_model=UsuarioResponse)
async def obter_usuario(
    usuario_id: UUID, servico: UsuarioServiceDep, gestor: GestorDep
) -> UsuarioResponse:
    return await servico.obter(usuario_id, por=gestor)


@router.patch(
    "/{usuario_id}",
    response_model=UsuarioResponse,
    summary="Edita nome, e-mail, papel ou ativa/desativa",
)
async def atualizar_usuario(
    usuario_id: UUID,
    dados: UsuarioAtualizar,
    servico: UsuarioServiceDep,
    gestor: GestorDep,
) -> UsuarioResponse:
    return await servico.atualizar(usuario_id, dados, por=gestor)


@router.post(
    "/{usuario_id}/redefinir-senha",
    response_model=UsuarioResponse,
    summary="Define nova senha provisória (troca obrigatória no próximo login)",
)
async def redefinir_senha(
    usuario_id: UUID, dados: RedefinirSenha, servico: UsuarioServiceDep, gestor: GestorDep
) -> UsuarioResponse:
    return await servico.redefinir_senha(usuario_id, dados, por=gestor)
