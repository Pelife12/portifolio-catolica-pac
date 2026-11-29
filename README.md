# 🍃 Sistema Especialista para Rastreabilidade de Compostagem Orgânica

[![Status](https://img.shields.io/badge/Status-Desenvolvimento_conclu%C3%ADdo-success)]()
[![Stack](https://img.shields.io/badge/Stack-React_PWA_|_FastAPI_|_PostgreSQL-blue)]()

> **Projeto de Portfólio (Engenharia de Software/Ciência da Computação)** <br>
> **Autor:** Felipe Bogo <br>
> **Instituição:** Centro Universitário Católica de Santa Catarina (Católica SC)

## 📖 Sobre o Projeto

Este repositório documenta a especificação, modelagem de requisitos e arquitetura de um software de apoio à decisão (estruturado como um **Sistema Especialista**) voltado para a gestão e certificação de usinas de compostagem de resíduos orgânicos. 

O objetivo principal do projeto é garantir o cumprimento ininterrupto da fase termofílica das leiras (temperaturas acima de 55°C) para eliminação de patógenos, automatizando as validações exigidas pelo Ministério da Agricultura e Pecuária (MAPA) no Brasil.

## ⚠️ O Problema e a Necessidade de Mercado

Atualmente, o monitoramento de pátios de compostagem sofre com uma polarização tecnológica:
1. **O Status Quo (Planilhas e Papel):** Sujeito a graves erros humanos, perdas de dados e fraudes temporais, impossibilitando uma rastreabilidade real.
2. **Soluções de Mercado (Telemetria IoT):** Dependem de hardwares importados caros (sensores de temperatura) e exigem conectividade de internet contínua (Wi-Fi/4G), algo que falha frequentemente em áreas agrícolas e pátios abertos ("sombras de sinal").

## 💡 A Inovação e a Solução Proposta

O sistema projetado inova ao atuar como um **meio-termo inteligente e resiliente**, centralizando todo o cálculo agronômico, coleta e emissão de laudos em uma única plataforma operável no campo:

- **Arquitetura PWA (Offline-First):** O operador insere a temperatura manualmente no meio do pátio com um smartphone, **totalmente offline**. O sistema armazena no cache do dispositivo e sincroniza os dados passivamente assim que uma rede Wi-Fi é detectada.
- **Motor de Regras Agronômicas:** O backend atua como o "cérebro" da operação, cruzando os dados coletados com a legislação do MAPA (Base de Conhecimento), bloqueando adulterações temporais e emitindo alertas preventivos.

## ⚙️ Especificação de Requisitos

A arquitetura foi mapeada com rigor técnico para o desenvolvimento futuro, destacando-se:

### Requisitos Funcionais (RF)
- **RF01:** Cálculo automático de traço biológico (Balanço Carbono/Nitrogênio e Umidade ideal).
- **RF02:** Trava lógica sistêmica impedindo a inserção de dados com datas retroativas a 24 horas.
- **RF03:** Disparo algorítmico de alertas ao gestor em caso de quebra de ciclo termofílico (queda de temperatura).
- **RF04:** Geração e exportação automática de laudos de auditoria em PDF.
- **RF05:** Sincronização assíncrona dos dados via *Service Workers* (PWA) ao detectar conectividade.

### Requisitos Não Funcionais e Restrições (RNF)
- **RNF01 (Auditoria):** Geração de Logs imutáveis com carimbo de tempo, geolocalização e usuário.
- **RNF03 (Usabilidade UX):** Interface adaptada com alto contraste e botões expandidos para uso de operadores com luvas no pátio.
- **Restrições Tecnológicas:** - **Frontend:** Desenvolvido obrigatoriamente em **React** (Ecossistema PWA).
  - **Backend:** Desenvolvido em **Python** (FastAPI/Django) para alta eficiência matemática no motor de inferência.
  - **Banco de Dados:** **PostgreSQL** para garantir persistência e relacionamento atômico (ACID) dos dados biológicos.

## 🚀 Roadmap de Desenvolvimento

O ciclo de desenvolvimento e implantação do software está dimensionado em 6 Sprints mensais:

- **Mês 1:** Infraestrutura, modelagem do Banco de Dados (PostgreSQL) e base da API RESTful.
- **Mês 2:** Codificação do Motor de Inferência (Python) e tradução das regras do MAPA.
- **Mês 3:** Desenvolvimento da interface UI/UX *mobile-first* (React).
- **Mês 4:** Conversão da aplicação para PWA, configurando IndexedDB para modo 100% offline.
- **Mês 5:** Integração Frontend/Backend e simulações de estresse de sincronização assíncrona.
- **Mês 6:** Homologação em usina parceira, ajustes práticos e *deploy* em produção.

## 📄 Arquivos do Repositório

Artigo científico completo formatado no padrão da Sociedade Brasileira de Computação (SBC), contendo a fundamentação teórica, análise de trabalhos correlatos, modelagem da arquitetura e conclusões do planejamento.
[PAC_COMPOSTAGEM_N3.pdf](https://github.com/user-attachments/files/28938844/PAC_COMPOSTAGEM_N3.pdf)

## 📸 O sistema em uso

As imagens e o vídeo abaixo foram gerados pelos [testes ponta a ponta](e2e/README.md), rodando o build de produção numa homologação limpa.

### Vídeo de demonstração

[![Prévia do vídeo de demonstração do SERCO](docs/video/serco-demonstracao.gif)](docs/video/serco-demonstracao.mp4)

**[▶ Assistir ao vídeo completo (MP4, 2 min)](docs/video/serco-demonstracao.mp4)**: primeiro acesso da gestora, gestão, traço da leira, coletas, alerta do motor, trava de 24 h, operador no celular com e sem rede, laudos conforme e não conforme.

### Primeiro acesso e gestão

| | |
| --- | --- |
| ![Tela de login](docs/imagens/01-login.png) | ![Troca obrigatória da senha provisória](docs/imagens/02-troca-de-senha.png) |
| **Login.** Instalação nova: só existe a gestora inicial, criada pelo `.env`. | **Primeiro acesso.** A senha provisória precisa ser trocada antes de qualquer tela. |
| ![Cadastro da usina com escolha de resíduos](docs/imagens/03-cadastro-da-usina.png) | ![Catálogo de resíduos da usina](docs/imagens/05-gestao-residuos.png) |
| **Cadastro da usina.** CNPJ validado, GPS e escolha dos resíduos do catálogo padrão. | **Gestão › Resíduos.** Ativos, inativos e lixeira, com os teores editáveis. |
| ![Exclusão definitiva na lixeira com confirmação](docs/imagens/06-lixeira-confirmacao.png) | ![Senha provisória entregue uma única vez](docs/imagens/07-usuario-criado.png) |
| **Lixeira.** Restaurar ou excluir de vez, com confirmação. | **Novo usuário.** A senha provisória aparece uma única vez, para entregar à pessoa. |

### Leiras, traço e coletas

| | |
| --- | --- |
| ![Traço calculado na montagem da leira](docs/imagens/10-nova-leira-traco.png) | ![Traço fora do ideal com orientação](docs/imagens/11-traco-fora-do-ideal.png) |
| **Nova leira (RF01).** C/N 30,4 e umidade 52,7 %, dentro do ideal. | **Mistura desequilibrada.** Só esterco: o sistema orienta a correção. |
| ![Alerta de queda brusca logo após a coleta](docs/imagens/14-alerta-na-coleta.png) | ![Coleta retroativa bloqueada pela trava de 24h](docs/imagens/15-trava-24h.png) |
| **Motor de alertas (RF03).** Queda de 11,5 °C detectada na hora. | **Trava de 24 h (RF02).** O app avisa antes; API e banco também recusam. |

### No pátio, pelo celular (online e offline)

| | | |
| :---: | :---: | :---: |
| <img src="docs/imagens/37-demo-coleta-celular.png" width="230" alt="Coleta de temperatura no celular"> | <img src="docs/imagens/23-coleta-offline.png" width="230" alt="Coleta salva no aparelho sem rede"> | <img src="docs/imagens/24-fila-offline.png" width="230" alt="Fila de envio offline"> |
| **Coleta.** +/− de 0,5 °C, GPS obrigatório. | **Sem rede.** A coleta fica salva no aparelho. | **Fila de envio.** Sobe sozinha quando a rede volta. |
| <img src="docs/imagens/22-offline-leiras.png" width="230" alt="Lista de leiras aberta sem rede"> | <img src="docs/imagens/25-fila-rejeitada.png" width="230" alt="Coleta antiga recusada na sincronização"> | <img src="docs/imagens/21-operador-historico.png" width="230" alt="Histórico da leira visto pelo operador"> |
| **App offline.** Abre do cache, com a lista consultável. | **Recusa na fila.** Coleta com mais de 24 h espera o operador. | **Operador.** Laudo e gestão bloqueados também na API. |

### Painel, alertas e laudo

| | |
| --- | --- |
| ![Painel de gestão](docs/imagens/31-demo-painel.png) | ![Central de alertas com alerta crítico](docs/imagens/32-demo-alertas.png) |
| **Painel do pátio.** Situação de cada leira no ciclo. | **Central de alertas.** LR-102 não atingiu 55 °C em 72 h. |
| ![Histórico da LR-101 com curva de temperatura](docs/imagens/33-demo-historico-lr101.png) | ![Painel no tema escuro](docs/imagens/35-demo-painel-escuro.png) |
| **Histórico da leira.** Curva, faixa termofílica e medições. | **Tema escuro**, com o mesmo contraste AA. |
| ![Laudo PDF conforme](docs/imagens/39-laudo-conforme.png) | ![Laudo PDF não conforme](docs/imagens/40-laudo-nao-conforme.png) |
| **Laudo PDF (RF04) · conforme.** Histórico, autores, GPS e hash SHA-256. | **Laudo PDF · não conforme.** O prazo venceu sem a fase termofílica. |

## 🛠️ Estado do desenvolvimento

Todas as entregas do cronograma (06/08 a 03/12) estão implementadas:

| Requisito | Onde está |
| --- | --- |
| RF01 · Traço C/N e umidade | `domain/services/calculo_de_traco.py` · tela Nova leira com cálculo em tempo real |
| RF02 · Trava de 24h | validação na API, gatilho no banco e checagem prévia no PWA |
| RF03 · Motor termofílico e alertas | `domain/services/motor_de_alertas.py` · central de alertas |
| RF04 · Laudo em PDF | `GET /api/v1/leiras/{id}/laudo` · botão "Laudo PDF" no histórico da leira |
| RF05 · Sincronização assíncrona | fila em IndexedDB, Background Sync e idempotência por `id_cliente` |
| RNF01 · Auditoria | timestamp com fuso, GPS obrigatório, usuário do token e `audit_log` imutável |
| RNF02 · Teto de 2 s | índices das consultas recorrentes e cabeçalho `Server-Timing` com aviso no log |
| RNF03 · Usabilidade de campo | alvos de 48–72 px, passo de 0,5 °C, contraste AA nos dois temas |

| Pasta | O que é |
| --- | --- |
| `backend/` | API FastAPI em Clean Architecture, PostgreSQL e migrations Alembic |
| `frontend/` | PWA em React, instalável e operável offline ([frontend/README.md](frontend/README.md)) |
| `e2e/` | Testes ponta a ponta com Playwright, que também geram os prints e o vídeo ([e2e/README.md](e2e/README.md)) |
| `docs/` | Imagens e vídeo de demonstração usados neste README |

### Testes

| Camada | Ferramenta | Cobertura |
| --- | --- | --- |
| Backend | pytest (138 testes) | Regras puras (traço, trava de 24 h, motor, conclusão do ciclo, CNPJ), serviços com dublês em memória, guardas de acesso via HTTP, JWT, PDF e tradução de erros do banco |
| Frontend | Vitest (47 testes) | Domínio do cliente (janela temporal, ciclo, temperatura, umidade, acesso, CNPJ), sincronizador da fila offline e mensagens de erro |
| Ponta a ponta | Playwright (59 passos) | Primeiro acesso, gestão, leiras, coletas online e **offline**, alertas, laudo, perfis, e verificações diretas na API e no PostgreSQL (gatilhos, `audit_log` imutável, idempotência, bcrypt, `Server-Timing`) |

```bash
cd backend && pytest -q                     # API
cd frontend && npm run teste                # PWA
cd e2e && npm install && npm run principal  # ponta a ponta (sobe uma homologação isolada)
```

### Desenvolvimento

```bash
docker compose up --build                       # PostgreSQL + API em http://localhost:8000
cd frontend && npm install && npm run dev        # PWA em http://localhost:5173
```

### Atalhos (Windows)

Na raiz do projeto, no terminal do VS Code, com o Docker Desktop aberto:

| Comando | O que faz |
| --- | --- |
| `.\serco subir` | Cria e sobe banco, API e PWA, e mostra o acesso do gestor inicial |
| `.\serco atualizar` | Reconstrói API e PWA com o código atual e recria os containers (o banco fica intacto) |
| `.\serco banco` | Aplica migrations pendentes e garante o gestor inicial |
| `.\serco demo` | Carrega a usina de demonstração (só numa instalação ainda sem usina) |
| `.\serco zerar-banco` | Apaga o banco e volta ao primeiro acesso, sem dados (pede confirmação) |
| `.\serco parar` | Para tudo, mantendo os dados |
| `.\serco status` | Mostra os containers e os endereços |
| `.\serco logs` | Acompanha o log da API |

### Primeiro acesso

Nada vem pré-cadastrado além de um gestor inicial, criado na primeira subida a partir do `.env` (`SERCO_GESTOR_EMAIL`, `SERCO_GESTOR_SENHA`, `SERCO_GESTOR_NOME`) quando o banco não tem nenhum usuário. O `.\serco subir` preenche esses valores se faltarem (com uma senha provisória aleatória) e os mostra no terminal.

1. O gestor entra com a senha provisória e é obrigado a **trocá-la**.
2. Em seguida **cadastra a usina** (uma por instalação) e escolhe com quais resíduos do catálogo padrão começar.
3. Em **Gestão**, cadastra os usuários (com senha provisória, trocada no primeiro login), edita a usina e mantém o catálogo de resíduos.

Perfis: o **operador** cadastra leiras, registra coletas e trata alertas; o **gestor** faz tudo isso, emite o laudo em PDF e administra a gestão. Usuários não são excluídos, só desativados (o nome continua nas coletas e laudos). Resíduos podem ser desativados e reativados, ou ir para a **lixeira**, de onde são restaurados ou excluídos de vez; as leiras guardam uma cópia dos valores do resíduo da época da montagem. Toda ação da gestão fica na auditoria.

### Homologação

Build de produção do PWA (Service Worker ativo) servido por nginx, API sem reload e segredo do JWT obrigatório:

```bash
JWT_SEGREDO=$(openssl rand -hex 32) docker compose -f docker-compose.homologacao.yml up --build -d
```

PWA em <http://localhost:8080> · documentação da API em <http://localhost:8000/docs>.

### Demonstração ponta a ponta

```bash
.\serco demo
# ou: docker compose -f docker-compose.homologacao.yml exec api python -m scripts.seed_demo
```

Só roda numa instalação ainda sem usina (logo depois de `.\serco zerar-banco`, por exemplo). O script cria uma usina de demonstração com um gestor, um operador e três leiras — uma conforme, uma não conforme (com alerta do motor) e uma em andamento — e imprime os acessos de teste no terminal. Roteiro sugerido:

1. **Entrar** como operador no celular e instalar o app ("Adicionar à tela inicial").
2. **Coletar** na LR-103: ajustar a temperatura com `+`/`−` (toque longo acelera), aguardar o GPS e registrar.
3. **Cortar a rede** (modo avião) e registrar outra coleta: ela vai para a **Fila**, com o marcador na aba.
4. **Voltar a rede**: a fila sobe sozinha (Background Sync), sem duplicar — o `id_cliente` garante a idempotência.
5. **Testar a trava de 24h**: no campo "Momento da coleta", voltar a data dois dias; o app avisa antes de enviar e a API/banco recusam.
6. Entrar como **gestor** no desktop: Painel do pátio, **Central de alertas** (LR-102 não atingiu 55 °C em 72 h) e histórico com a curva de temperatura.
7. **Emitir o laudo** da LR-101 (conforme) e da LR-102 (não conforme) e conferir o hash de integridade no rodapé.

> Os dados históricos da demonstração são gravados com os gatilhos desligados **apenas dentro da transação do script**, porque aferições de dias atrás violam a trava de 24h. Nenhum caminho da API consegue fazer isso.

---
*Este projeto foi desenvolvido como requisito de avaliação (N3) acadêmica, da engenharia de requisitos e do planejamento arquitetural até a implementação, os testes e a homologação.*
