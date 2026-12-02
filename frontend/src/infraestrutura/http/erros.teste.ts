import { describe, expect, it } from 'vitest'

import { descreverErro, ErroDeApi, ErroDeRede } from './erros'

describe('descreverErro', () => {
  it('login recusado não é confundido com sessão expirada', () => {
    const erro = new ErroDeApi(401, 'CredenciaisInvalidas', 'Credenciais inválidas.')
    expect(descreverErro(erro)).toMatch(/E-mail ou senha incorretos/)
  })

  it('token vencido ou inválido pede novo login', () => {
    const erro = new ErroDeApi(401, 'NaoAutenticado', 'Token expirado.')
    expect(descreverErro(erro)).toMatch(/Sessão expirada/)
  })

  it('recusa da trava de 24h orienta conferir o relógio', () => {
    const erro = new ErroDeApi(422, 'AfericaoForaDaJanela', 'Coleta retroativa.')
    expect(descreverErro(erro)).toMatch(/trava de 24 horas/)
  })

  it('sem rede pede nova tentativa e não promete que o dado ficou salvo', () => {
    expect(descreverErro(new ErroDeRede())).toMatch(/tente de novo/)
    expect(descreverErro(new ErroDeRede())).not.toMatch(/salvo/)
  })
})
