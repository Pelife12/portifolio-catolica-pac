"""Cria o gestor inicial na primeira subida, com o banco sem usuários.

Roda no entrypoint do container, depois das migrations e antes da API. Lê
SERCO_GESTOR_EMAIL, SERCO_GESTOR_SENHA e SERCO_GESTOR_NOME do ambiente (.env).
Com qualquer usuário já cadastrado, não faz nada.

Uso manual (dentro do container):
    docker compose exec api python -m scripts.garantir_gestor_inicial
"""

import asyncio
import sys

from app.application.services.gestor_inicial_service import GestorInicialService
from app.domain.exceptions import RegraDeNegocioViolada
from app.infrastructure.config.settings import get_settings
from app.infrastructure.database.session import SessionLocal
from app.infrastructure.repositories.auditoria_repository_sqlalchemy import (
    AuditoriaRepositorySQLAlchemy,
)
from app.infrastructure.repositories.usuario_repository_sqlalchemy import (
    UsuarioRepositorySQLAlchemy,
)
from app.infrastructure.security.hash_bcrypt import HashDeSenhaBcrypt


async def garantir() -> int:
    settings = get_settings()
    async with SessionLocal() as session:
        servico = GestorInicialService(
            UsuarioRepositorySQLAlchemy(session),
            AuditoriaRepositorySQLAlchemy(session),
            HashDeSenhaBcrypt(),
        )
        try:
            resultado = await servico.garantir(
                settings.serco_gestor_email,
                settings.serco_gestor_senha,
                settings.serco_gestor_nome,
            )
        except RegraDeNegocioViolada as erro:
            # Não derruba a API: ela sobe, mas ninguém consegue entrar até o .env
            # ser corrigido. A mensagem diz exatamente o que falta.
            print(f"[gestor inicial] ATENÇÃO: {erro.mensagem}", file=sys.stderr)
            return 1
        await session.commit()

    if resultado.criado:
        print(
            f"[gestor inicial] Criado: {resultado.email}. "
            "Entre com a senha de SERCO_GESTOR_SENHA; a troca é obrigatória no primeiro acesso."
        )
    else:
        print("[gestor inicial] Já existem usuários; nada a fazer.")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(garantir()))
