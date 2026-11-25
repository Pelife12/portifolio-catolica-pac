"""Rotas do catálogo de resíduos da usina.

Leitura para todos (a montagem da leira usa a lista de ativos); escrita e ciclo
de vida (desativar, reativar, lixeira, restaurar, excluir de vez) para a gestão.
"""

from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.deps import GestorDep, ResiduoServiceDep, UsuarioLiberadoDep
from app.application.dto.residuo import ResiduoAtualizar, ResiduoCriar, ResiduoResponse
from app.application.ports.repositorios import SituacaoDoResiduo

router = APIRouter(prefix="/residuos", tags=["Resíduos"])


@router.get("", response_model=list[ResiduoResponse])
async def listar_residuos(
    servico: ResiduoServiceDep,
    _: UsuarioLiberadoDep,
    # Padrão "ativos": é o que a montagem de leira precisa.
    situacao: SituacaoDoResiduo = Query(default=SituacaoDoResiduo.ATIVOS),
    limite: int = Query(default=200, ge=1, le=500),
    deslocamento: int = Query(default=0, ge=0),
) -> list[ResiduoResponse]:
    return await servico.listar(situacao, limite, deslocamento)


@router.get("/{residuo_id}", response_model=ResiduoResponse)
async def obter_residuo(
    residuo_id: UUID, servico: ResiduoServiceDep, _: UsuarioLiberadoDep
) -> ResiduoResponse:
    return await servico.obter(residuo_id)


@router.post("", response_model=ResiduoResponse, status_code=status.HTTP_201_CREATED)
async def criar_residuo(
    dados: ResiduoCriar, servico: ResiduoServiceDep, gestor: GestorDep
) -> ResiduoResponse:
    return await servico.criar(dados, por=gestor)


@router.patch("/{residuo_id}", response_model=ResiduoResponse)
async def atualizar_residuo(
    residuo_id: UUID, dados: ResiduoAtualizar, servico: ResiduoServiceDep, gestor: GestorDep
) -> ResiduoResponse:
    return await servico.atualizar(residuo_id, dados, por=gestor)


@router.post("/{residuo_id}/desativar", response_model=ResiduoResponse)
async def desativar_residuo(
    residuo_id: UUID, servico: ResiduoServiceDep, gestor: GestorDep
) -> ResiduoResponse:
    return await servico.desativar(residuo_id, por=gestor)


@router.post("/{residuo_id}/reativar", response_model=ResiduoResponse)
async def reativar_residuo(
    residuo_id: UUID, servico: ResiduoServiceDep, gestor: GestorDep
) -> ResiduoResponse:
    return await servico.reativar(residuo_id, por=gestor)


@router.post(
    "/{residuo_id}/lixeira",
    response_model=ResiduoResponse,
    summary="Move para a lixeira (restaurável)",
)
async def mover_para_lixeira(
    residuo_id: UUID, servico: ResiduoServiceDep, gestor: GestorDep
) -> ResiduoResponse:
    return await servico.mover_para_lixeira(residuo_id, por=gestor)


@router.post("/{residuo_id}/restaurar", response_model=ResiduoResponse)
async def restaurar_residuo(
    residuo_id: UUID, servico: ResiduoServiceDep, gestor: GestorDep
) -> ResiduoResponse:
    return await servico.restaurar(residuo_id, por=gestor)


@router.delete(
    "/{residuo_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Exclui de vez um resíduo da lixeira (sem volta)",
)
async def excluir_residuo(
    residuo_id: UUID, servico: ResiduoServiceDep, gestor: GestorDep
) -> None:
    await servico.excluir_definitivamente(residuo_id, por=gestor)
