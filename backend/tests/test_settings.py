"""Configuração: URL do banco no formato que as plataformas de hospedagem entregam."""

import pytest

from app.infrastructure.config.settings import Settings


@pytest.mark.parametrize(
    "url",
    [
        "postgresql://u:s@host:5432/db",
        "postgres://u:s@host:5432/db",
        "postgresql+asyncpg://u:s@host:5432/db",
    ],
)
def test_database_url_sempre_usa_o_driver_assincrono(url):
    settings = Settings(_env_file=None, database_url=url)
    assert str(settings.database_url) == "postgresql+asyncpg://u:s@host:5432/db"
