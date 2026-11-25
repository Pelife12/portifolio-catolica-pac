"""Agregador das rotas da versão 1 da API."""

from fastapi import APIRouter

from app.api.v1.routes import (
    afericoes,
    alertas,
    auth,
    laudos,
    leiras,
    primeiro_acesso,
    residuos,
    saude,
    traco,
    usinas,
    usuarios,
)

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(saude.router)
api_router.include_router(auth.router)
api_router.include_router(primeiro_acesso.router)
api_router.include_router(usinas.router)
api_router.include_router(usuarios.router)
api_router.include_router(residuos.router)
api_router.include_router(leiras.router)
api_router.include_router(traco.router)
api_router.include_router(afericoes.router)
api_router.include_router(alertas.router)
api_router.include_router(laudos.router)
