#!/usr/bin/env bash
# Aplica as migrations pendentes e sobe a API. O banco é sempre levado ao estado
# descrito pelos modelos Python antes de a aplicação começar a atender.
set -e

echo "Aplicando migrations (alembic upgrade head)..."
alembic upgrade head

# Banco sem usuários: cria o gestor inicial a partir do .env. Falha aqui não
# impede a API de subir; a mensagem no log diz o que configurar.
python -m scripts.garantir_gestor_inicial || true

# --reload só em desenvolvimento: em homologação o código não muda em execução
# e o reloader só consumiria recursos.
if [ "${AMBIENTE:-desenvolvimento}" = "desenvolvimento" ]; then
    echo "Iniciando a API (desenvolvimento, com reload)..."
    exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
fi

# PORT vem da plataforma (Railway, Render...); localmente fica a 8000. Atrás do
# proxy da plataforma, os cabeçalhos X-Forwarded-* dela são confiáveis.
echo "Iniciando a API (${AMBIENTE}) na porta ${PORT:-8000}..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --workers 2 \
    --proxy-headers --forwarded-allow-ips="*"
