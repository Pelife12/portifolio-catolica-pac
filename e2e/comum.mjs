// Utilidades compartilhadas pelos roteiros E2E do SERCO.
// Ambiente: homologação isolada do script ambiente.sh (PWA :8090, API :8010, banco :5442).
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const BASE = 'http://localhost:8090'
export const API = 'http://localhost:8010/api/v1'
// Prints, vídeos e laudos gerados pelos roteiros (fora do Git).
export const SAIDA = process.env.SAIDA_E2E ?? fileURLToPath(new URL('./saida', import.meta.url))
export const PRINTS = path.join(SAIDA, 'prints')
export const VIDEOS = path.join(SAIDA, 'videos')
export const ARQUIVOS = path.join(SAIDA, 'arquivos')
for (const d of [PRINTS, VIDEOS, ARQUIVOS]) fs.mkdirSync(d, { recursive: true })

// Pátio fictício (Jaraguá do Sul/SC)
export const GPS = { latitude: -26.4861, longitude: -49.0668, accuracy: 8 }

export const resultados = []
let falhas = 0
let grupoInterrompido = false

/** Começa um grupo de etapas dependentes: depois da primeira falha, as seguintes são puladas. */
export function novoGrupo() {
  grupoInterrompido = false
}

export async function etapa(nome, fn) {
  const inicio = Date.now()
  if (grupoInterrompido) {
    resultados.push({ nome, ok: null, detalhe: 'pulada (etapa anterior falhou)', ms: 0 })
    console.log(`  – ${nome} — pulada`)
    return
  }
  try {
    const detalhe = await fn()
    resultados.push({ nome, ok: true, detalhe: detalhe ?? '', ms: Date.now() - inicio })
    console.log(`  ✔ ${nome}${detalhe ? ' — ' + detalhe : ''}`)
  } catch (erro) {
    falhas += 1
    grupoInterrompido = true
    resultados.push({ nome, ok: false, detalhe: String(erro?.message ?? erro).split('\n')[0], ms: Date.now() - inicio })
    console.log(`  ✘ ${nome} — ${String(erro?.message ?? erro).split('\n')[0]}`)
  }
}

export function verificar(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem)
}

export function totalDeFalhas() {
  return falhas
}

export function salvarResultados(arquivo) {
  fs.writeFileSync(path.join(SAIDA, arquivo), JSON.stringify(resultados, null, 2))
}

export const pausa = (ms) => new Promise((r) => setTimeout(r, ms))

/** Legenda para o vídeo; some nos prints. */
export async function legenda(page, texto) {
  await page.evaluate((t) => {
    let el = document.getElementById('e2e-legenda')
    if (!el) {
      el = document.createElement('div')
      el.id = 'e2e-legenda'
      el.style.cssText =
        'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99999;' +
        'max-width:min(92vw,760px);padding:10px 18px;border-radius:12px;' +
        'background:rgba(15,23,32,.92);color:#fff;font:600 15px/1.4 "IBM Plex Sans",system-ui,sans-serif;' +
        'box-shadow:0 6px 24px rgba(0,0,0,.35);text-align:center;pointer-events:none'
      document.body.appendChild(el)
    }
    el.textContent = t
    el.style.display = 'block'
  }, texto).catch(() => {})
}

export async function print(page, nome, opcoes = {}) {
  await page.evaluate(() => {
    const el = document.getElementById('e2e-legenda')
    if (el) el.style.display = 'none'
  }).catch(() => {})
  // Com o cabeçalho fixo, a captura de página inteira precisa partir do topo.
  if (opcoes.fullPage) await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {})
  await pausa(250)
  await page.screenshot({ path: path.join(PRINTS, `${nome}.png`), ...opcoes })
  await page.evaluate(() => {
    const el = document.getElementById('e2e-legenda')
    if (el) el.style.display = 'block'
  }).catch(() => {})
}

/** Escolhe a opção de um <select> cujo texto começa com o prefixo. */
export async function escolherOpcao(select, prefixo) {
  const valor = await select.evaluate((el, p) => {
    const op = [...el.options].find((o) => o.textContent.trim().startsWith(p))
    return op ? op.value : null
  }, prefixo)
  if (!valor) throw new Error(`Opção "${prefixo}" não encontrada`)
  await select.selectOption(valor)
}

export async function login(email, senha) {
  const r = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username: email, password: senha }),
  })
  return { status: r.status, corpo: await r.json().catch(() => null) }
}

export async function api(metodo, caminho, token, corpo) {
  const r = await fetch(`${API}${caminho}`, {
    method: metodo,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(corpo ? { 'Content-Type': 'application/json' } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  })
  let json = null
  try {
    json = await r.json()
  } catch {}
  return { status: r.status, corpo: json, cabecalhos: r.headers }
}

export function sql(comando) {
  try {
    const saida = execSync(
      `docker exec serco-e2e-db-1 psql -U compostagem -d compostagem -tA -c "${comando.replace(/"/g, '\\"')}"`,
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    )
    return { ok: true, saida: saida.trim() }
  } catch (erro) {
    return { ok: false, saida: String(erro.stderr || erro.message).trim() }
  }
}

export const contextoBase = {
  locale: 'pt-BR',
  timezoneId: 'America/Sao_Paulo',
  geolocation: GPS,
  permissions: ['geolocation'],
  acceptDownloads: true,
  colorScheme: 'light',
}

/** Interrompe o roteiro quando um grupo do qual os seguintes dependem falhou. */
export function exigirGrupoOk(nome) {
  if (grupoInterrompido) {
    console.log(`\nGrupo ${nome} falhou; o restante depende dele. Encerrando.`)
    salvarResultados('resultados-principal.json')
    process.exit(1)
  }
}
