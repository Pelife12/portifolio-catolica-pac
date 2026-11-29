// Roteiro E2E com os dados de demonstração (seed_demo): histórico de dias,
// laudo conforme e não conforme, alerta crítico do motor e painel cheio.
import path from 'node:path'
import { chromium } from 'playwright'

import {
  ARQUIVOS, BASE, VIDEOS, api, contextoBase, etapa, legenda, login, novoGrupo, pausa, print,
  salvarResultados, totalDeFalhas, verificar,
} from './comum.mjs'

const GESTORA = { email: 'gestor@demo.example.com', senha: 'demo-gestor-2026' }
const OPERADOR = { email: 'operador@demo.example.com', senha: 'demo-operador-2026' }

const navegador = await chromium.launch({ channel: 'chrome', headless: true, slowMo: 60 })
const token = (await login(GESTORA.email, GESTORA.senha)).corpo.access_token
const leiras = (await api('GET', '/leiras', token)).corpo
const id = (codigo) => leiras.find((l) => l.codigo === codigo).id

console.log('\nD. Demonstração · gestora (desktop)')
novoGrupo()
const ctx = await navegador.newContext({
  ...contextoBase,
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: path.join(VIDEOS, 'c-demo-gestora'), size: { width: 1280, height: 800 } },
})
ctx.setDefaultTimeout(15000)
const g = await ctx.newPage()

await etapa('D01 login da gestora da demonstração', async () => {
  await g.goto(`${BASE}/entrar`)
  await g.getByLabel('E-mail').fill(GESTORA.email)
  await g.getByLabel('Senha').fill(GESTORA.senha)
  await g.getByRole('button', { name: 'Entrar', exact: true }).click()
  await g.waitForURL('**/leiras')
  await g.getByRole('link', { name: 'LR-101' }).waitFor()
  await legenda(g, 'Usina de demonstração: três leiras com dias de histórico')
  await pausa(1500)
  await print(g, '30-demo-leiras', { fullPage: true })
})

await etapa('D02 painel com alerta crítico do motor', async () => {
  await g.getByRole('link', { name: 'Painel' }).click()
  await g.getByRole('heading', { name: 'Painel de gestão' }).waitFor()
  await g.getByRole('link', { name: 'LR-102' }).first().waitFor()
  await legenda(g, 'Painel: LR-102 exige atenção')
  await pausa(1800)
  await print(g, '31-demo-painel', { fullPage: true })
})

await etapa('D03 central de alertas: não atingiu a fase termofílica', async () => {
  await g.getByRole('link', { name: 'Alertas' }).click()
  await g.getByText(/não atingiu/i).first().waitFor()
  await legenda(g, 'Alerta crítico: LR-102 não chegou a 55 °C nas primeiras 72 h')
  await pausa(1800)
  await print(g, '32-demo-alertas', { fullPage: true })
})

await etapa('D04 histórico da LR-101 (conforme)', async () => {
  await g.goto(`${BASE}/leiras/${id('LR-101')}`)
  await g.getByRole('heading', { name: 'Curva de temperatura' }).waitFor()
  await legenda(g, 'LR-101: atingiu 57,5 °C às 40 h, dentro do prazo de 72 h')
  await pausa(2000)
  await print(g, '33-demo-historico-lr101', { fullPage: true })
})

async function emitirLaudo(codigo, arquivo) {
  await g.goto(`${BASE}/leiras/${id(codigo)}`)
  await g.getByRole('heading', { name: 'Curva de temperatura' }).waitFor()
  const [download, resposta] = await Promise.all([
    g.waitForEvent('download'),
    g.waitForResponse((r) => r.url().endsWith('/laudo')),
    g.getByRole('button', { name: 'Laudo PDF' }).click(),
  ])
  await download.saveAs(path.join(ARQUIVOS, arquivo))
  return resposta.headers()
}

await etapa('D05 laudo PDF da LR-101 (conforme)', async () => {
  await legenda(g, 'Emissão do laudo PDF da LR-101')
  const h = await emitirLaudo('LR-101', 'laudo-LR-101.pdf')
  verificar(h['x-laudo-hash']?.length === 64, 'sem hash')
  await pausa(1500)
  return `nº ${h['x-laudo-numero']}`
})

await etapa('D06 histórico e laudo da LR-102 (não conforme)', async () => {
  await g.goto(`${BASE}/leiras/${id('LR-102')}`)
  await g.getByRole('heading', { name: 'Curva de temperatura' }).waitFor()
  await legenda(g, 'LR-102: pico de 52 °C às 70 h. O prazo venceu sem a fase termofílica.')
  await pausa(2000)
  await print(g, '34-demo-historico-lr102', { fullPage: true })
  const h = await emitirLaudo('LR-102', 'laudo-LR-102.pdf')
  return `nº ${h['x-laudo-numero']}`
})

await etapa('D07 tema escuro', async () => {
  await g.getByRole('link', { name: 'Painel' }).click()
  await g.getByRole('heading', { name: 'Painel de gestão' }).waitFor()
  await g.getByRole('button', { name: /tema/i }).first().click()
  await legenda(g, 'Tema escuro, com o mesmo contraste AA')
  await pausa(1800)
  await print(g, '35-demo-painel-escuro', { fullPage: true })
  await g.getByRole('button', { name: /tema/i }).first().click()
})

await ctx.close()

console.log('\nE. Demonstração · operador (celular)')
novoGrupo()
const ctxO = await navegador.newContext({
  ...contextoBase,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  recordVideo: { dir: path.join(VIDEOS, 'd-demo-operador'), size: { width: 390, height: 844 } },
})
ctxO.setDefaultTimeout(15000)
const o = await ctxO.newPage()

await etapa('E01 operador registra coleta na LR-103', async () => {
  await o.goto(`${BASE}/entrar`)
  await o.getByLabel('E-mail').fill(OPERADOR.email)
  await o.getByLabel('Senha').fill(OPERADOR.senha)
  await o.getByRole('button', { name: 'Entrar', exact: true }).click()
  await o.waitForURL('**/leiras')
  await o.getByRole('link', { name: 'LR-103' }).waitFor()
  await print(o, '36-demo-operador-leiras')
  await o.goto(`${BASE}/leiras/${id('LR-103')}/afericao`)
  await o.getByText(/GPS capturado/).waitFor({ timeout: 10000 })
  const menos = o.getByRole('button', { name: /Diminuir/ })
  for (let i = 0; i < 4; i += 1) await menos.press('Enter')
  await o.getByLabel('Umidade').fill('54')
  await legenda(o, 'LR-103 ainda aquecendo: 53 °C, fase mesofílica')
  await pausa(1500)
  await print(o, '37-demo-coleta-celular')
  await o.getByRole('button', { name: 'Registrar aferição' }).click()
  await o.waitForURL('**/registrada')
  await pausa(1200)
  await print(o, '38-demo-coleta-registrada')
})

await ctxO.close()
await navegador.close()
salvarResultados('resultados-demo.json')
console.log(`\nFalhas: ${totalDeFalhas()}`)
