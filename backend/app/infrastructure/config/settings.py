"""Configuração da aplicação, carregada de variáveis de ambiente."""

from functools import lru_cache

from pydantic import Field, PostgresDsn, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Aplicação
    nome_app: str = "API de Rastreabilidade de Compostagem"
    versao_app: str = "0.1.0"
    ambiente: str = Field(default="desenvolvimento")
    debug: bool = Field(default=False)

    # Banco de dados
    database_url: PostgresDsn = Field(
        default="postgresql+asyncpg://compostagem:compostagem@localhost:5432/compostagem"
    )
    db_echo: bool = Field(default=False)

    @field_validator("database_url", mode="before")
    @classmethod
    def _usar_driver_assincrono(cls, valor: object) -> object:
        """Plataformas como o Railway entregam "postgresql://..." (ou "postgres://");
        a aplicação usa o driver assíncrono asyncpg."""
        if isinstance(valor, str):
            for prefixo in ("postgres://", "postgresql://"):
                if valor.startswith(prefixo):
                    return "postgresql+asyncpg://" + valor[len(prefixo):]
        return valor
    db_pool_size: int = Field(default=5)
    db_max_overflow: int = Field(default=10)

    # CORS: origens liberadas para o PWA em React
    origens_permitidas: list[str] = Field(default=["http://localhost:5173"])

    # Autenticação JWT. O segredo DEVE ser sobrescrito por variável de ambiente
    # em produção — o valor padrão serve apenas para o ambiente local.
    jwt_segredo: str = Field(
        default="troque-este-segredo-em-producao-com-uma-chave-longa-e-aleatoria"
    )
    jwt_algoritmo: str = Field(default="HS256")
    jwt_expira_minutos: int = Field(default=60 * 8)  # jornada de trabalho

    # Regras de negócio parametrizáveis (usadas a partir da Sprint 2)
    janela_retroativa_horas: int = Field(default=24)
    temperatura_termofilica_minima: float = Field(default=55.0)
    prazo_fase_termofilica_horas: int = Field(default=72)
    # Queda considerada "brusca" entre duas aferições consecutivas (RF03).
    queda_brusca_delta_celsius: float = Field(default=10.0)

    # Gestor inicial: criado só quando o banco não tem nenhum usuário. A senha é
    # provisória (troca obrigatória no primeiro login).
    serco_gestor_email: str | None = Field(default=None)
    serco_gestor_senha: str | None = Field(default=None)
    serco_gestor_nome: str = Field(default="Gestor da usina")

    # RNF02: teto de tempo de resposta; acima dele a requisição é registrada no log.
    teto_tempo_resposta_ms: int = Field(default=2000)


@lru_cache
def get_settings() -> Settings:
    """Cacheado para que o .env seja lido uma única vez por processo."""
    return Settings()
