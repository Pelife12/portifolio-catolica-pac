"""Rotas da usina da instalação (o SERCO atende uma única usina).

O cadastro acontece no primeiro acesso (/primeiro-acesso/usina); aqui ficam a
consulta, para todos, e a edição, para a gestão. Não há exclusão.
"""

from fastapi import APIRouter

from app.api.deps import GestorDep, UsinaServiceDep, UsuarioLiberadoDep
from app.application.dto.usina import UsinaAtualizar, UsinaResponse

router = APIRouter(prefix="/usina", tags=["Usina"])


@router.get("", response_model=UsinaResponse, summary="Dados da usina da instalação")
async def obter_usina(servico: UsinaServiceDep, _: UsuarioLiberadoDep) -> UsinaResponse:
    return await servico.obter()


@router.patch("", response_model=UsinaResponse, summary="Edita a usina (gestão)")
async def atualizar_usina(
    dados: UsinaAtualizar, servico: UsinaServiceDep, gestor: GestorDep
) -> UsinaResponse:
    return await servico.atualizar(dados, por=gestor)
