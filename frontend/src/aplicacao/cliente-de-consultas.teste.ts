/**
 * Sem rede, nada pode ficar pausado esperando a conexão: a coleta precisa falhar
 * para cair na fila, e a leitura precisa terminar (com a cópia do Service Worker
 * ou com erro). Regressão do "enviando sem fim" visto no celular em produção.
 */

import { onlineManager, QueryObserver } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ErroDeRede } from '@/infraestrutura/http/erros'

import { criarClienteDeConsultas } from './cliente-de-consultas'

describe('cliente de consultas sem rede', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', { onLine: false })
    onlineManager.setOnline(false)
  })

  afterEach(() => {
    onlineManager.setOnline(true)
    vi.unstubAllGlobals()
  })

  it('executa a mutação na hora, para a coleta poder ir para a fila', async () => {
    const cliente = criarClienteDeConsultas()
    const enviar = vi.fn(async () => {
      throw new ErroDeRede()
    })

    const mutacao = cliente.getMutationCache().build(cliente, { mutationFn: enviar })
    await expect(mutacao.execute(undefined)).rejects.toBeInstanceOf(ErroDeRede)

    expect(enviar).toHaveBeenCalledTimes(1)
    expect(mutacao.state.isPaused).toBe(false)
  })

  it('encerra a leitura com erro em vez de pausar a repetição', async () => {
    const cliente = criarClienteDeConsultas()
    const buscar = vi.fn(async () => {
      throw new ErroDeRede()
    })

    const observador = new QueryObserver(cliente, { queryKey: ['leiras'], queryFn: buscar })
    const terminou = new Promise((resolver) => {
      const parar = observador.subscribe((resultado) => {
        if (resultado.status === 'error') {
          parar()
          resolver(resultado.fetchStatus)
        }
      })
    })

    await expect(terminou).resolves.toBe('idle')
    expect(buscar).toHaveBeenCalledTimes(1)
  })
})
