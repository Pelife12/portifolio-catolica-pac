# Testes ponta a ponta (E2E)

Roteiros em [Playwright](https://playwright.dev) que usam o sistema como uma pessoa usaria, no build de produção (Service Worker ativo), e conferem o resultado na tela, na API e no banco.

| Roteiro | O que cobre |
| --- | --- |
| `e2e-principal.mjs` | Instalação zerada → primeiro acesso da gestora, gestão de resíduos (lixeira), usuários e usina, traço da leira, coletas, alerta do motor, trava de 24 h, laudo · operador no celular, online e **offline** (fila no IndexedDB, sincronização, coleta recusada) · verificações diretas na API e no PostgreSQL (gatilhos, `audit_log`, idempotência, bcrypt, `Server-Timing`) |
| `e2e-demo.mjs` | Dados de demonstração: painel, alerta crítico, histórico de 12 dias, laudo conforme e não conforme, tema escuro, coleta no celular |

## Como rodar

Pré-requisitos: Docker Desktop, Node 20 e Google Chrome instalado (o Playwright usa o Chrome da máquina).

```bash
cd e2e
npm install
npx playwright install ffmpeg   # gravação de vídeo
npm run principal                # sobe a homologação isolada e roda o roteiro principal
npm run demo                     # recria com os dados de demonstração e roda o segundo roteiro
```

A homologação de teste é um projeto Docker separado (`serco-e2e`, portas 8090/8010/5442), com volume próprio: não mexe no ambiente de `.\serco`. Para removê-la: `bash ambiente.sh parar`.

Saída em `e2e/saida/` (fora do Git): `prints/`, `videos/` (um `.webm` por contexto), `arquivos/` (laudos PDF) e `resultados-*.json` com cada passo, situação e tempo. `python montar_video.py saida` junta as gravações num `.mp4` com cartelas (requer `pip install imageio-ffmpeg pillow`).
