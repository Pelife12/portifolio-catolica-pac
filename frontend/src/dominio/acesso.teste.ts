import { describe, expect, it } from 'vitest'

import {
  ehGestao,
  etapaPendente,
  gerarSenhaProvisoria,
  TAMANHO_MINIMO_DA_SENHA,
} from './acesso'

describe('acesso', () => {
  it('gestão é só o gestor', () => {
    expect(ehGestao('gestor')).toBe(true)
    expect(ehGestao('operador')).toBe(false)
    expect(ehGestao(undefined)).toBe(false)
  })

  it('senha provisória legível e acima do mínimo da API', () => {
    const senha = gerarSenhaProvisoria(() => new Uint8Array(12).map((_, i) => i))
    expect(senha).toBe('abcd-efgh-jkmn')
    expect(senha.length).toBeGreaterThanOrEqual(TAMANHO_MINIMO_DA_SENHA)
    expect(gerarSenhaProvisoria()).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/)
    expect(gerarSenhaProvisoria()).not.toMatch(/[01ilo]/)
  })
})

describe('etapa pendente do primeiro acesso', () => {
  const base = { troca_de_senha_obrigatoria: false, usina_id: 'u1', papel: 'gestor' as const }

  it('senha provisória vem antes da usina', () => {
    expect(etapaPendente({ ...base, troca_de_senha_obrigatoria: true, usina_id: null })).toBe(
      'troca_de_senha',
    )
  })

  it('gestor sem usina cadastra; operador sem usina espera a gestão', () => {
    expect(etapaPendente({ ...base, usina_id: null })).toBe('usina')
    expect(etapaPendente({ ...base, usina_id: null, papel: 'operador' })).toBe('sem_usina')
  })

  it('configurado, nada pendente', () => {
    expect(etapaPendente(base)).toBeNull()
  })
})
