"""Rotas do primeiro acesso do gestor: catálogo padrão e cadastro da usina.

Usam o usuário apenas autenticado (não o "liberado"), porque existem justamente
para concluir a configuração. A troca de senha fica em /auth/trocar-senha.
"""

from fastapi import APIRouter, status

from app.api.deps import PrimeiroAcessoServiceDep, UsuarioAtualDep
from app.application.dto.residuo import ResiduoPadraoResponse
from app.application.dto.usina import UsinaInicial, UsinaResponse

router = APIRouter(prefix="/primeiro-acesso", tags=["Primeiro acesso"])


@router.get(
    "/residuos-padrao",
    response_model=list[ResiduoPadraoResponse],
    summary="Catálogo padrão oferecido no cadastro da usina",
)
async def residuos_padrao(
    servico: PrimeiroAcessoServiceDep, _: UsuarioAtualDep
) -> list[ResiduoPadraoResponse]:
    return servico.residuos_padrao()


@router.post(
    "/usina",
    response_model=UsinaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Cadastra a usina da instalação e os resíduos escolhidos",
)
async def configurar_usina(
    dados: UsinaInicial, servico: PrimeiroAcessoServiceDep, usuario: UsuarioAtualDep
) -> UsinaResponse:
    return await servico.configurar_usina(usuario, dados)
