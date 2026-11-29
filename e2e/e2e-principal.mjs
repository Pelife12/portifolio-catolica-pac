// Roteiro E2E principal: instalação zerada → primeiro acesso → gestão → leiras →
// coletas online e offline → verificações diretas na API e no banco.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

import {
  API, ARQUIVOS, BASE, VIDEOS, api, contextoBase, escolherOpcao, etapa, exigirGrupoOk, legenda, login, novoGrupo,
  pausa, print, salvarResultados, sql, totalDeFalhas, verificar,
} from './comum.mjs'

const GESTOR = { email: 'gestora@usinaverde.com.br', provisoria: 'provisoria-e2e-2026', nova: 'Usina-Verde-2026' }
const OPERADOR = { nome: 'Carlos Souza', email: 'operador@usinaverde.com.br', provisoria: '', nova: 'Patio-Seguro-2026' }
const estado = {}

const navegador = await chromium.launch({ channel: 'chrome', headless: true, slowMo: 60 })

// ===========================================================================
// ETAPA A — gestora no desktop
// ===========================================================================
console.log('\nA. Gestora (desktop)')
const ctxG = await navegador.newContext({
  ...contextoBase,
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: path.join(VIDEOS, 'a-gestora'), size: { width: 1280, height: 800 } },
})
ctxG.setDefaultTimeout(15000)
const g = await ctxG.newPage()
g.on('dialog', (d) => d.accept())

await etapa('A01 tela de login e redirecionamento sem sessão', async () => {
  await g.goto(`${BASE}/leiras`)
  await g.waitForURL('**/entrar')
  await g.getByRole('heading', { name: 'Entrar no pátio' }).waitFor()
  await legenda(g, 'Instalação nova: só existe a gestora inicial, criada a partir do .env')
  await pausa(1500)
  await print(g, '01-login')
})

await etapa('A02 login com senha errada é recusado', async () => {
  await g.getByLabel('E-mail').fill(GESTOR.email)
  await g.getByLabel('Senha').fill('senha-errada-123')
  await g.getByRole('button', { name: 'Entrar', exact: true }).click()
  await g.getByText('E-mail ou senha incorretos, ou usuário inativo.').waitFor({ timeout: 8000 })
  await print(g, '01b-login-recusado')
  await legenda(g, 'Senha errada: mesma mensagem para e-mail inexistente ou senha incorreta')
  await pausa(1500)
})

await etapa('A03 login com senha provisória leva à troca obrigatória', async () => {
  await g.getByLabel('Senha').fill(GESTOR.provisoria)
  await g.getByRole('button', { name: 'Entrar', exact: true }).click()
  await g.waitForURL('**/primeiro-acesso/senha')
  await legenda(g, 'Primeiro acesso: a troca da senha provisória é obrigatória')
  await pausa(1200)
  await print(g, '02-troca-de-senha')
})

await etapa('A04 API bloqueia rotas com senha provisória (403 com pendência)', async () => {
  const { corpo } = await login(GESTOR.email, GESTOR.provisoria)
  const r = await api('GET', '/leiras', corpo.access_token)
  verificar(r.status === 403 && r.corpo?.pendencia === 'troca_de_senha', `status ${r.status} ${JSON.stringify(r.corpo)}`)
  return 'GET /leiras → 403, pendencia=troca_de_senha'
})

await etapa('A05 troca da senha provisória', async () => {
  await g.getByLabel('Nova senha', { exact: true }).fill(GESTOR.nova)
  await g.getByLabel('Repita a nova senha').fill(GESTOR.nova)
  await g.getByRole('button', { name: /Trocar senha e/ }).click()
  await g.waitForURL('**/primeiro-acesso/usina')
})

await etapa('A06 cadastro da usina recusa CNPJ inválido', async () => {
  await legenda(g, 'Cadastro obrigatório da usina, com CNPJ validado pelos dígitos verificadores')
  await g.getByLabel('Nome da usina').fill('Usina Verde Compostagem')
  await g.getByLabel('CNPJ').fill('11222333000100')
  await g.getByLabel('Endereço').fill('Estrada Geral do Rio Cerro, km 4 · Jaraguá do Sul/SC')
  await g.getByRole('button', { name: 'Concluir e entrar no pátio' }).click()
  await g.getByText(/CNPJ inválido|dígitos/i).first().waitFor({ timeout: 5000 })
  await pausa(1000)
})

await etapa('A07 cadastro da usina com CNPJ válido, GPS e escolha de resíduos', async () => {
  await g.getByLabel('CNPJ').fill('11222333000181')
  await g.getByRole('button', { name: /Usar a localização deste aparelho/ }).click()
  await pausa(800)
  // Desmarca um resíduo do catálogo para provar que só os escolhidos são gravados.
  await g.getByLabel(/Papelão picado/).uncheck()
  await g.getByText('9 de 10').waitFor()
  await legenda(g, 'Resíduos do catálogo padrão: a gestora escolhe com quais começar (9 de 10)')
  await pausa(1500)
  await print(g, '03-cadastro-da-usina', { fullPage: true })
  await g.getByRole('button', { name: 'Concluir e entrar no pátio' }).click()
  await g.waitForURL('**/leiras')
  await g.getByRole('heading', { name: 'Leiras' }).waitFor()
  await legenda(g, 'Pátio liberado. Ainda sem leiras.')
  await pausa(1500)
  await print(g, '04-leiras-vazio')
})

// ---------------------------------------------------------------- resíduos
await etapa('A08 gestão de resíduos: catálogo com 9 ativos', async () => {
  await g.getByRole('link', { name: 'Gestão' }).click()
  await g.waitForURL('**/gestao/residuos')
  await g.locator('.lista-gestao > li').first().waitFor()
  const n = await g.locator('.lista-gestao > li').count()
  verificar(n === 9, `esperava 9 ativos, achou ${n}`)
  await legenda(g, 'Gestão › Resíduos: catálogo da usina, editável')
  await pausa(1200)
  await print(g, '05-gestao-residuos', { fullPage: true })
  return `${n} ativos`
})

const itemResiduo = (nome) => g.locator('.lista-gestao > li').filter({ hasText: nome })

await etapa('A09 cadastrar novo resíduo', async () => {
  await g.getByRole('button', { name: 'Novo resíduo' }).click()
  await g.getByLabel('Nome').fill('Bagaço de cana')
  await g.getByLabel('Papel na mistura').selectOption('rico_em_carbono')
  await g.getByLabel('Carbono').fill('45')
  await g.getByLabel('Nitrogênio').fill('0,5')
  await g.getByLabel('Umidade').fill('50')
  await legenda(g, 'Novo resíduo com os teores da análise da usina')
  await pausa(1000)
  await g.getByRole('button', { name: 'Cadastrar resíduo' }).click()
  await itemResiduo('Bagaço de cana').waitFor()
})

await etapa('A10 editar resíduo', async () => {
  await itemResiduo('Bagaço de cana').getByRole('button', { name: 'Editar' }).click()
  await g.getByLabel('Nitrogênio').fill('0,6')
  await g.getByRole('button', { name: 'Salvar alterações' }).click()
  await itemResiduo('Bagaço de cana').getByText(/N 0,60%/).waitFor()
})

await etapa('A11 desativar e reativar resíduo', async () => {
  await itemResiduo('Bagaço de cana').getByRole('button', { name: 'Desativar' }).click()
  await g.getByRole('button', { name: 'Inativos', exact: true }).click()
  await itemResiduo('Bagaço de cana').waitFor()
  await legenda(g, 'Inativo: sai da montagem de leira, mas pode voltar')
  await pausa(1200)
  await itemResiduo('Bagaço de cana').getByRole('button', { name: 'Reativar' }).click()
  await g.getByRole('button', { name: 'Ativos', exact: true }).click()
  await itemResiduo('Bagaço de cana').waitFor()
})

await etapa('A12 lixeira: mover, restaurar e excluir de vez', async () => {
  await itemResiduo('Bagaço de cana').getByRole('button', { name: 'Mover para a lixeira' }).click()
  await g.getByRole('button', { name: 'Lixeira', exact: true }).click()
  await itemResiduo('Bagaço de cana').waitFor()
  await itemResiduo('Bagaço de cana').getByRole('button', { name: 'Restaurar' }).click()
  await g.getByRole('button', { name: 'Ativos', exact: true }).click()
  await itemResiduo('Bagaço de cana').waitFor()
  await itemResiduo('Bagaço de cana').getByRole('button', { name: 'Mover para a lixeira' }).click()
  await g.getByRole('button', { name: 'Lixeira', exact: true }).click()
  await itemResiduo('Bagaço de cana').getByRole('button', { name: 'Excluir de vez' }).click()
  await legenda(g, 'Lixeira: restaurar ou excluir de vez. A exclusão definitiva pede confirmação.')
  await pausa(1500)
  await print(g, '06-lixeira-confirmacao')
  await g.getByRole('button', { name: 'Excluir definitivamente' }).click()
  await g.getByText('Lixeira vazia').waitFor()
})

// ---------------------------------------------------------------- usuários
await etapa('A13 cadastrar operador com senha provisória', async () => {
  await g.getByRole('link', { name: 'Usuários' }).click()
  await g.getByRole('button', { name: 'Novo usuário' }).click()
  await g.getByLabel('Nome').fill(OPERADOR.nome)
  await g.getByLabel('E-mail').fill(OPERADOR.email)
  await g.getByLabel('Perfil').selectOption('operador')
  OPERADOR.provisoria = await g.getByLabel('Senha provisória').inputValue()
  verificar(OPERADOR.provisoria.length >= 8, 'senha provisória não gerada')
  await legenda(g, 'Novo operador: o sistema gera a senha provisória')
  await pausa(1200)
  await g.getByRole('button', { name: 'Cadastrar' }).click()
  await g.getByText('A senha aparece só agora.').waitFor()
  await legenda(g, 'A senha provisória aparece uma única vez, para entregar ao operador')
  await pausa(1500)
  await print(g, '07-usuario-criado')
  await g.getByRole('button', { name: 'Pronto, já entreguei' }).click()
})

const itemUsuario = (nome) => g.locator('.lista-gestao > li').filter({ hasText: nome })

await etapa('A14 desativar e reativar operador', async () => {
  await itemUsuario(OPERADOR.nome).getByRole('button', { name: 'Desativar' }).click()
  await itemUsuario(OPERADOR.nome).getByText('Desativado').waitFor()
  const r = await login(OPERADOR.email, OPERADOR.provisoria)
  verificar(r.status === 401, `operador desativado conseguiu logar (${r.status})`)
  await itemUsuario(OPERADOR.nome).getByRole('button', { name: 'Reativar' }).click()
  await itemUsuario(OPERADOR.nome).getByText('Desativado').waitFor({ state: 'detached' })
  return 'login de usuário desativado → 401'
})

await etapa('A15 redefinir senha do operador', async () => {
  await itemUsuario(OPERADOR.nome).getByRole('button', { name: 'Redefinir senha' }).click()
  await g.getByText('A senha aparece só agora.').waitFor()
  const texto = await g.locator('dl').filter({ hasText: 'Senha provisória' }).innerText()
  const nova = texto.split('\n').map((l) => l.trim()).find((l) => /^[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/i.test(l))
  verificar(nova, `senha nova não encontrada em: ${texto}`)
  const antiga = await login(OPERADOR.email, OPERADOR.provisoria)
  verificar(antiga.status === 401, 'senha antiga ainda funciona')
  OPERADOR.provisoria = nova
  await g.getByRole('button', { name: 'Pronto, já entreguei' }).click()
  await legenda(g, 'Usuários não são excluídos, só desativados: o nome continua nas coletas e laudos')
  await pausa(1200)
  await print(g, '08-gestao-usuarios')
})

await etapa('A16 editar dados da usina', async () => {
  await g.getByRole('link', { name: 'Usina' }).click()
  await g.getByLabel('Endereço').fill('Estrada Geral do Rio Cerro, km 4,5 · Jaraguá do Sul/SC')
  await g.getByRole('button', { name: 'Salvar' }).first().click()
  await pausa(1200)
  const r = await api('GET', '/usina', (await login(GESTOR.email, GESTOR.nova)).corpo.access_token)
  verificar(r.corpo?.endereco?.includes('km 4,5'), `endereço não salvo: ${r.corpo?.endereco}`)
  verificar(r.corpo?.cnpj === '11222333000181' || r.corpo?.cnpj?.replace(/\D/g, '') === '11222333000181', `cnpj ${r.corpo?.cnpj}`)
  await legenda(g, 'Gestão › Usina')
  await pausa(1000)
  await print(g, '09-gestao-usina')
})

// ---------------------------------------------------------------- leiras
async function novaLeira(codigo, mistura) {
  await g.getByRole('link', { name: 'Leiras' }).click()
  await g.getByRole('button', { name: 'Nova leira' }).click()
  await g.getByLabel('Código da leira').fill(codigo)
  for (let i = 0; i < mistura.length; i += 1) {
    if (i > 0) await g.getByRole('button', { name: 'Adicionar resíduo' }).click()
    await escolherOpcao(g.getByLabel('Resíduo', { exact: true }).nth(i), mistura[i][0])
    await g.getByLabel('Massa (kg)').nth(i).fill(String(mistura[i][1]))
  }
}

await etapa('A17 nova leira com traço dentro do ideal (C/N 30,43 · umidade 52,71%)', async () => {
  await novaLeira('LR-201', [['Esterco bovino', 650], ['Cama de frango', 200], ['Serragem', 250], ['Folhas secas', 100]])
  await g.getByText('30,4', { exact: true }).first().waitFor({ timeout: 8000 })
  await g.getByText('52,7%', { exact: true }).first().waitFor()
  await legenda(g, 'Traço calculado na hora: C/N 30,4 e umidade 52,7%, dentro do ideal')
  await pausa(2000)
  await print(g, '10-nova-leira-traco', { fullPage: true })
  await g.getByRole('button', { name: 'Cadastrar leira' }).click()
  await g.waitForURL('**/leiras')
  await g.getByRole('link', { name: 'LR-201' }).waitFor()
  return 'C/N 30,43 · umidade 52,71%'
})

await etapa('A18 nova leira com traço fora do ideal mostra orientação', async () => {
  await novaLeira('LR-202', [['Esterco bovino', 1000]])
  await g.getByText(/C\/N baixa/).first().waitFor({ timeout: 8000 })
  await legenda(g, 'Só esterco: C/N baixa. O sistema orienta a correção da mistura.')
  await pausa(1800)
  await print(g, '11-traco-fora-do-ideal')
  await g.getByRole('button', { name: 'Cadastrar leira' }).click()
  await g.waitForURL('**/leiras')
})

await etapa('A19 traço gravado na leira e cópia dos valores na composição', async () => {
  const token = (await login(GESTOR.email, GESTOR.nova)).corpo.access_token
  const leiras = (await api('GET', '/leiras', token)).corpo
  const lr201 = leiras.find((l) => l.codigo === 'LR-201')
  estado.lr201 = lr201.id
  estado.lr202 = leiras.find((l) => l.codigo === 'LR-202').id
  verificar(Number(lr201.relacao_cn_inicial) === 30.43, `C/N ${lr201.relacao_cn_inicial}`)
  verificar(Number(lr201.umidade_inicial_percentual) === 52.71, `umidade ${lr201.umidade_inicial_percentual}`)
  const comp = (await api('GET', `/leiras/${lr201.id}/composicao`, token)).corpo
  verificar(comp.length === 4 && comp.every((c) => c.residuo_nome), 'composição sem cópia dos valores')
  return `${leiras.length} leiras, composição com ${comp.length} itens`
})

// ---------------------------------------------------------------- coletas
async function coletar(leiraId, alvo, umidade) {
  await g.goto(`${BASE}/leiras/${leiraId}/afericao`)
  await g.getByText(/GPS capturado/).waitFor({ timeout: 10000 })
  const passos = Math.round((alvo - 55) / 0.5)
  const botao = g.getByRole('button', { name: passos >= 0 ? /Aumentar/ : /Diminuir/ })
  for (let i = 0; i < Math.abs(passos); i += 1) await botao.press('Enter')
  if (umidade !== undefined) await g.getByLabel('Umidade').fill(String(umidade))
}

await etapa('A20 coleta online (62 °C, umidade 55%)', async () => {
  await coletar(estado.lr201, 62, 55)
  await g.getByText('62,0').first().waitFor()
  await legenda(g, 'Coleta de campo: +/− de 0,5 °C, GPS obrigatório e horário do aparelho')
  await pausa(1500)
  await print(g, '12-nova-afericao')
  await g.getByRole('button', { name: 'Registrar aferição' }).click()
  await g.waitForURL('**/registrada')
  await legenda(g, 'Registrada no servidor, com trilha de auditoria')
  await pausa(1500)
  await print(g, '13-afericao-registrada')
})

await etapa('A21 queda brusca (62 → 50,5 °C) gera alerta do motor', async () => {
  await coletar(estado.lr201, 50.5)
  await g.getByRole('button', { name: 'Registrar aferição' }).click()
  await g.waitForURL('**/registrada')
  await g.getByText(/Queda brusca/i).first().waitFor({ timeout: 8000 })
  await legenda(g, 'O motor de inferência detectou queda de 11,5 °C entre leituras')
  await pausa(1800)
  await print(g, '14-alerta-na-coleta')
})

await etapa('A22 trava de 24h: coleta de 2 dias atrás é bloqueada na tela', async () => {
  await coletar(estado.lr201, 58)
  const d = new Date(Date.now() - 48 * 3600 * 1000)
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  await g.getByLabel('Momento da coleta').fill(local)
  await g.getByText(/mais de 24 horas/).waitFor()
  verificar(await g.getByRole('button', { name: 'Registrar aferição' }).isDisabled(), 'botão não foi desabilitado')
  await legenda(g, 'Trava de 24 h: o app avisa antes; a API e o banco também recusam')
  await pausa(1800)
  await print(g, '15-trava-24h')
})

await etapa('A23 central de alertas: reconhecer e resolver', async () => {
  await g.getByRole('link', { name: 'Alertas' }).click()
  await g.getByText(/Queda brusca/i).first().waitFor()
  await legenda(g, 'Central de alertas')
  await pausa(1200)
  await print(g, '16-central-de-alertas')
  await g.getByRole('button', { name: 'Reconhecer' }).first().click()
  await g.getByRole('button', { name: 'Reconhecidos', exact: true }).click()
  await g.getByText(/Queda brusca/i).first().waitFor()
  await legenda(g, 'Reconhecido: fica registrado quem assumiu e quando')
  await pausa(1200)
  await g.getByRole('button', { name: 'Marcar como resolvido' }).first().click()
  await g.getByRole('button', { name: 'Resolvidos', exact: true }).click()
  await g.getByText(/reconhecido em/).first().waitFor()
})

await etapa('A24 painel de gestão', async () => {
  await g.getByRole('link', { name: 'Painel' }).click()
  await g.getByRole('heading', { name: 'Painel de gestão' }).waitFor()
  await g.getByRole('link', { name: 'LR-201' }).first().waitFor()
  await legenda(g, 'Painel do pátio')
  await pausa(1500)
  await print(g, '17-painel', { fullPage: true })
})

await etapa('A25 histórico da leira com curva e laudo PDF', async () => {
  await g.goto(`${BASE}/leiras/${estado.lr201}`)
  await g.getByRole('heading', { name: 'Curva de temperatura' }).waitFor()
  await legenda(g, 'Histórico da leira: curva, alertas e medições com horário, temperatura e coordenadas')
  await pausa(1500)
  await print(g, '18-historico-da-leira', { fullPage: true })
  const [download, resposta] = await Promise.all([
    g.waitForEvent('download'),
    g.waitForResponse((r) => r.url().endsWith('/laudo')),
    g.getByRole('button', { name: 'Laudo PDF' }).click(),
  ])
  const destino = path.join(ARQUIVOS, 'laudo-LR-201-em-andamento.pdf')
  await download.saveAs(destino)
  const hash = resposta.headers()['x-laudo-hash']
  verificar(hash && hash.length === 64, 'sem X-Laudo-Hash')
  estado.hashLaudo = hash
  await legenda(g, 'Laudo PDF emitido com hash de integridade SHA-256')
  await pausa(1500)
  return `${download.suggestedFilename()} · hash ${hash.slice(0, 12)}…`
})

await etapa('A26 minha conta: troca de senha', async () => {
  await g.getByRole('link', { name: 'Minha conta' }).click()
  await g.getByRole('heading', { name: 'Minha conta' }).waitFor()
  await print(g, '19-minha-conta')
  await g.getByLabel('Nova senha', { exact: true }).fill('Usina-Verde-2027')
  await g.getByLabel('Repita a nova senha').fill('Usina-Verde-2027')
  await g.getByRole('button', { name: 'Trocar senha', exact: true }).click()
  await g.getByText('Senha trocada').waitFor()
  GESTOR.nova = 'Usina-Verde-2027'
  verificar((await login(GESTOR.email, GESTOR.nova)).status === 200, 'nova senha não funciona')
  await pausa(1000)
})

await etapa('A27 sair da conta', async () => {
  await g.getByRole('button', { name: 'Sair da conta' }).click()
  await g.waitForURL('**/entrar')
})

await ctxG.close()
exigirGrupoOk('A')

// ===========================================================================
// ETAPA B — operador no celular (online e offline)
// ===========================================================================
console.log('\nB. Operador (celular)')
novoGrupo()
const ctxO = await navegador.newContext({
  ...contextoBase,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  recordVideo: { dir: path.join(VIDEOS, 'b-operador'), size: { width: 390, height: 844 } },
})
ctxO.setDefaultTimeout(15000)
const o = await ctxO.newPage()
o.on('dialog', (d) => d.accept())

await etapa('B01 primeiro login do operador com troca de senha', async () => {
  await o.goto(`${BASE}/entrar`)
  await legenda(o, 'Operador no celular: primeiro login')
  await o.getByLabel('E-mail').fill(OPERADOR.email)
  await o.getByLabel('Senha').fill(OPERADOR.provisoria)
  await o.getByRole('button', { name: 'Entrar', exact: true }).click()
  await o.waitForURL('**/primeiro-acesso/senha')
  await o.getByLabel('Nova senha', { exact: true }).fill(OPERADOR.nova)
  await o.getByLabel('Repita a nova senha').fill(OPERADOR.nova)
  await o.getByRole('button', { name: /Trocar senha e/ }).click()
  await o.waitForURL('**/leiras')
  await o.getByRole('link', { name: 'LR-201' }).waitFor()
  await legenda(o, 'Lista de leiras do pátio')
  await pausa(1500)
  await print(o, '20-operador-leiras')
})

await etapa('B02 operador não vê a gestão nem acessa pela URL', async () => {
  verificar((await o.getByRole('link', { name: 'Gestão' }).count()) === 0, 'aba Gestão visível para operador')
  await o.goto(`${BASE}/gestao/usuarios`)
  await o.waitForURL('**/leiras')
})

await etapa('B03 laudo indisponível para o operador (tela e API)', async () => {
  await o.goto(`${BASE}/leiras/${estado.lr201}`)
  await o.getByRole('heading', { name: 'Curva de temperatura' }).waitFor()
  verificar(await o.getByRole('button', { name: 'Laudo PDF' }).isDisabled(), 'botão do laudo habilitado')
  const token = (await login(OPERADOR.email, OPERADOR.nova)).corpo.access_token
  const r = await api('GET', `/leiras/${estado.lr201}/laudo`, token)
  verificar(r.status === 403, `laudo para operador retornou ${r.status}`)
  const u = await api('GET', '/usuarios', token)
  verificar(u.status === 403, `/usuarios para operador retornou ${u.status}`)
  await legenda(o, 'Operador: laudo e gestão bloqueados também na API (403)')
  await pausa(1500)
  await print(o, '21-operador-historico')
  return 'laudo → 403 · /usuarios → 403'
})

await etapa('B04 Service Worker ativo controlando a página', async () => {
  await o.evaluate(() => navigator.serviceWorker.ready)
  if (!(await o.evaluate(() => Boolean(navigator.serviceWorker.controller)))) await o.reload()
  const controlado = await o.evaluate(() => Boolean(navigator.serviceWorker.controller))
  verificar(controlado, 'sem Service Worker controlando')
  // Visita online as telas que serão usadas offline (cache de leitura).
  await o.goto(`${BASE}/leiras/${estado.lr201}/afericao`)
  await o.getByText(/GPS capturado/).waitFor({ timeout: 10000 })
  await o.goto(`${BASE}/leiras`)
  await o.getByRole('link', { name: 'LR-201' }).waitFor()
  return 'sw.js controlando'
})

const tokenOperador = (await login(OPERADOR.email, OPERADOR.nova)).corpo.access_token
const contarAfericoes = async () => (await api('GET', `/afericoes?leira_id=${estado.lr201}&limite=500`, tokenOperador)).corpo.length

await etapa('B05 sem rede: app abre do cache e mostra as leiras', async () => {
  estado.antesOffline = await contarAfericoes()
  await ctxO.setOffline(true)
  await o.reload()
  await o.getByRole('link', { name: 'LR-201' }).waitFor({ timeout: 10000 })
  await legenda(o, 'SEM REDE: o app abre do cache e a lista continua consultável')
  await pausa(1800)
  await print(o, '22-offline-leiras')
})

async function coletarCelular(alvo) {
  await o.goto(`${BASE}/leiras/${estado.lr201}/afericao`).catch(() => {})
  await o.getByText(/GPS capturado/).waitFor({ timeout: 10000 })
  const passos = Math.round((alvo - 55) / 0.5)
  const botao = o.getByRole('button', { name: passos >= 0 ? /Aumentar/ : /Diminuir/ })
  for (let i = 0; i < Math.abs(passos); i += 1) await botao.press('Enter')
}

await etapa('B06 coleta offline vai para a fila do aparelho', async () => {
  await coletarCelular(57.5)
  await legenda(o, 'Coleta sem rede')
  await pausa(1000)
  await o.getByRole('button', { name: 'Registrar aferição' }).click()
  await o.waitForURL('**/registrada')
  await o.getByText(/Aguardando envio/).waitFor()
  await legenda(o, 'Sem rede, a coleta fica salva no aparelho (IndexedDB) e entra na fila')
  await pausa(1800)
  await print(o, '23-coleta-offline')
})

await etapa('B07 segunda coleta offline', async () => {
  await coletarCelular(59)
  await o.getByRole('button', { name: 'Registrar aferição' }).click()
  await o.waitForURL('**/registrada')
  await o.getByText(/Aguardando envio/).waitFor()
})

await etapa('B08 fila de envio mostra as duas coletas pendentes', async () => {
  await o.goto(`${BASE}/fila`).catch(() => {})
  await o.getByRole('heading', { name: 'Fila de envio' }).waitFor()
  const n = await o.getByText('na fila', { exact: true }).count()
  verificar(n === 2, `esperava 2 na fila, achou ${n}`)
  const servidor = await contarAfericoes()
  verificar(servidor === estado.antesOffline, 'coleta chegou ao servidor estando offline')
  await legenda(o, 'Fila de envio: 2 coletas guardadas no aparelho')
  await pausa(1800)
  await print(o, '24-fila-offline')
  return `2 na fila · servidor ainda com ${servidor}`
})

await etapa('B09 simula coleta que ficou mais de 24h na fila', async () => {
  // Envelhece uma das coletas no IndexedDB para exercitar a recusa da trava na sincronização.
  await o.evaluate(() => new Promise((ok, falha) => {
    const pedido = indexedDB.open('serco', 1)
    pedido.onsuccess = () => {
      const tx = pedido.result.transaction('fila_afericoes', 'readwrite')
      const store = tx.objectStore('fila_afericoes')
      const todos = store.getAll()
      todos.onsuccess = () => {
        const item = todos.result.sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))[1]
        item.dados.registrado_em = new Date(Date.now() - 30 * 3600 * 1000).toISOString()
        store.put(item)
      }
      tx.oncomplete = () => ok()
      tx.onerror = () => falha(tx.error)
    }
  }))
})

await etapa('B10 rede volta: fila sincroniza sozinha, válida entra e a velha é rejeitada', async () => {
  await ctxO.setOffline(false)
  await legenda(o, 'Rede de volta: a fila sobe sozinha')
  const limite = Date.now() + 30000
  while (Date.now() < limite && (await contarAfericoes()) < estado.antesOffline + 1) await pausa(1000)
  const depois = await contarAfericoes()
  verificar(depois === estado.antesOffline + 1, `servidor tem ${depois}, esperava ${estado.antesOffline + 1}`)
  await o.reload()
  await o.getByText(/Envio rejeitado · trava de 24 h/).waitFor({ timeout: 15000 })
  await legenda(o, 'A coleta válida chegou. A de 30 h atrás foi recusada pela trava e espera o operador.')
  await pausa(2000)
  await print(o, '25-fila-rejeitada')
  return `servidor ${estado.antesOffline} → ${depois}`
})

await etapa('B11 descartar coleta rejeitada', async () => {
  await o.getByRole('button', { name: 'Descartar' }).click()
  await o.getByText(/Envio rejeitado/).waitFor({ state: 'detached' })
})

await etapa('B12 Background Sync com o app fechado', async () => {
  await ctxO.setOffline(true)
  await coletarCelular(60)
  await o.getByRole('button', { name: 'Registrar aferição' }).click()
  await o.waitForURL('**/registrada')
  const antes = await contarAfericoes()
  const registrouSync = await o.evaluate(async () => {
    const r = await navigator.serviceWorker.ready
    const tags = r.sync ? await r.sync.getTags() : []
    return tags
  })
  await o.close()
  await ctxO.setOffline(false)
  const limite = Date.now() + 45000
  while (Date.now() < limite && (await contarAfericoes()) === antes) await pausa(1500)
  const depois = await contarAfericoes()
  if (depois === antes) {
    // Fallback documentado: ao reabrir o app, a fila sobe pela página.
    const reaberta = await ctxO.newPage()
    await reaberta.goto(`${BASE}/fila`)
    const lim2 = Date.now() + 20000
    while (Date.now() < lim2 && (await contarAfericoes()) === antes) await pausa(1000)
    const final = await contarAfericoes()
    verificar(final === antes + 1, 'coleta não subiu nem ao reabrir o app')
    await reaberta.close()
    return `Background Sync não disparou no navegador headless (tags: ${JSON.stringify(registrouSync)}); subiu ao reabrir o app`
  }
  return `subiu com o app fechado (tags registradas: ${JSON.stringify(registrouSync)})`
})

await ctxO.close()

// ===========================================================================
// ETAPA C — verificações diretas na API e no banco
// ===========================================================================
console.log('\nC. API e banco')
novoGrupo()
const tokenG = (await login(GESTOR.email, GESTOR.nova)).corpo.access_token

await etapa('C01 login com e-mail inexistente → 401 com mesma mensagem', async () => {
  const a = await login('ninguem@usinaverde.com.br', 'qualquer-coisa')
  const b = await login(GESTOR.email, 'senha-errada-123')
  verificar(a.status === 401 && b.status === 401, `${a.status}/${b.status}`)
  verificar(a.corpo.mensagem === b.corpo.mensagem, 'mensagens diferentes')
  return a.corpo.mensagem
})

await etapa('C02 token inválido → 401', async () => {
  const r = await api('GET', '/leiras', 'abc.def.ghi')
  verificar(r.status === 401, `status ${r.status}`)
})

await etapa('C03 API recusa coleta retroativa (422)', async () => {
  const r = await api('POST', '/afericoes', tokenOperador, {
    leira_id: estado.lr201, temperatura_celsius: 58,
    registrado_em: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
    latitude: -26.4861, longitude: -49.0668, id_cliente: crypto.randomUUID(),
  })
  verificar(r.status === 422, `status ${r.status}`)
  return r.corpo.mensagem
})

await etapa('C04 API recusa coleta sem GPS (422)', async () => {
  const r = await api('POST', '/afericoes', tokenOperador, {
    leira_id: estado.lr201, temperatura_celsius: 58, registrado_em: new Date().toISOString(),
  })
  verificar(r.status === 422, `status ${r.status}`)
})

await etapa('C05 idempotência: mesmo id_cliente duas vezes → 201 e depois 200', async () => {
  const corpo = {
    leira_id: estado.lr202, temperatura_celsius: 41.5, registrado_em: new Date().toISOString(),
    latitude: -26.4861, longitude: -49.0668, id_cliente: crypto.randomUUID(),
  }
  const a = await api('POST', '/afericoes', tokenOperador, corpo)
  const b = await api('POST', '/afericoes', tokenOperador, corpo)
  verificar(a.status === 201 && b.status === 200 && a.corpo.id === b.corpo.id, `${a.status}/${b.status}`)
  return 'mesmo id devolvido'
})

await etapa('C06 autor da coleta vem do token, não do corpo', async () => {
  const eu = (await api('GET', '/auth/eu', tokenOperador)).corpo
  const r = await api('POST', '/afericoes', tokenOperador, {
    leira_id: estado.lr202, temperatura_celsius: 43, registrado_em: new Date().toISOString(),
    latitude: -26.4861, longitude: -49.0668, id_cliente: crypto.randomUUID(),
    usuario_id: '00000000-0000-0000-0000-000000000000',
  })
  verificar(r.corpo.usuario_id === eu.id, 'usuario_id do corpo foi aceito')
})

await etapa('C07 gatilho do banco recusa UPDATE retroativo direto no SQL', async () => {
  const r = sql("UPDATE afericoes SET registrado_em = now() - interval '3 days' WHERE id = (SELECT id FROM afericoes LIMIT 1)")
  verificar(!r.ok && /24 horas/.test(r.saida), `UPDATE passou: ${r.saida}`)
  return r.saida.split('\n')[0]
})

await etapa('C08 audit_log não aceita UPDATE nem DELETE', async () => {
  const total = sql('SELECT count(*) FROM audit_log').saida
  const d = sql('DELETE FROM audit_log')
  const u = sql("UPDATE audit_log SET entidade = 'x'")
  verificar(!d.ok && !u.ok, 'audit_log foi alterado')
  verificar(sql('SELECT count(*) FROM audit_log').saida === total, 'contagem mudou')
  return `${total} registros intactos · ${d.saida.split('\n')[0]}`
})

await etapa('C09 banco recusa o papel administrador', async () => {
  const r = sql("UPDATE usuarios SET papel = 'administrador' WHERE email = 'operador@usinaverde.com.br'")
  verificar(!r.ok, 'papel administrador aceito')
})

await etapa('C10 hash do laudo é reproduzível', async () => {
  const r = await api('GET', `/leiras/${estado.lr201}/laudo`, tokenG)
  const hash = r.cabecalhos.get('x-laudo-hash')
  verificar(r.status === 200, `status ${r.status}`)
  verificar(hash, 'sem hash')
  // Entre a emissão pela tela e agora houve coletas novas (fila e background sync): o hash precisa mudar.
  verificar(hash !== estado.hashLaudo, 'hash não mudou após novas coletas')
  const r2 = await api('GET', `/leiras/${estado.lr201}/laudo`, tokenG)
  verificar(r2.cabecalhos.get('x-laudo-hash') === hash, 'duas emissões seguidas com hashes diferentes')
  return 'mesmo histórico → mesmo hash; histórico novo → hash novo'
})

await etapa('C11 senhas guardadas só como hash bcrypt', async () => {
  const r = sql("SELECT count(*) FROM usuarios WHERE senha_hash NOT LIKE '$2b$%'")
  verificar(r.ok && r.saida === '0', r.saida)
})

await etapa('C12 tempo de resposta (RNF02): Server-Timing abaixo de 2 s', async () => {
  const r = await api('GET', '/leiras', tokenG)
  const st = r.cabecalhos.get('server-timing') ?? ''
  const ms = Number(/dur=([\d.]+)/.exec(st)?.[1])
  verificar(ms < 2000, st)
  return `${ms} ms`
})

await navegador.close()

fs.writeFileSync(path.join(ARQUIVOS, 'estado.json'), JSON.stringify({ estado, GESTOR, OPERADOR }, null, 2))
salvarResultados('resultados-principal.json')
console.log(`\nFalhas: ${totalDeFalhas()}`)
