#!/usr/bin/env bash
# Sobe (ou recria do zero) a homologação isolada dos testes E2E.
#   ./ambiente.sh            recria o banco e sobe
#   ./ambiente.sh --build    reconstrói as imagens antes
#   ./ambiente.sh demo       recria e carrega os dados de demonstração
#   ./ambiente.sh parar      derruba tudo e apaga o volume
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"
RAIZ="$(dirname "$AQUI")"
set -a; . "$AQUI/ambiente-de-teste.env"; set +a
COMPOSE=(docker compose -f "$RAIZ/docker-compose.homologacao.yml" -p serco-e2e)

"${COMPOSE[@]}" down -v >/dev/null 2>&1 || true
[ "${1:-}" = "parar" ] && { echo "ambiente de teste removido"; exit 0; }
if [ "${1:-}" = "--build" ]; then "${COMPOSE[@]}" up -d --build; else "${COMPOSE[@]}" up -d; fi >/dev/null 2>&1

for _ in $(seq 1 90); do
  if curl -sf http://localhost:8010/api/v1/saude >/dev/null && curl -sf http://localhost:8090/ >/dev/null; then
    [ "${1:-}" = "demo" ] && docker exec serco-e2e-api-1 python -m scripts.seed_demo >/dev/null
    echo "ambiente pronto: PWA http://localhost:8090 · API http://localhost:8010/docs"
    exit 0
  fi
  sleep 2
done
echo "o ambiente não respondeu a tempo"; exit 1
