/**
 * Largura real de um elemento, atualizada quando ele muda de tamanho.
 *
 * Usado pelo gráfico: desenhar o SVG na largura medida (1 unidade = 1 px) mantém
 * o texto do mesmo tamanho em qualquer tela, em vez de esticá-lo com o viewBox.
 */

import { useCallback, useEffect, useState } from 'react'

export function usarLarguraDoElemento<T extends HTMLElement>(
  larguraInicial: number,
): [(elemento: T | null) => void, number] {
  const [elemento, definirElemento] = useState<T | null>(null)
  const [largura, definirLargura] = useState(larguraInicial)

  // Ref de callback: funciona mesmo quando o elemento só aparece depois do
  // primeiro render (o gráfico não renderiza enquanto não há pontos).
  const ref = useCallback((novo: T | null) => definirElemento(novo), [])

  useEffect(() => {
    if (!elemento) return
    // Medição imediata: o gráfico já nasce na largura certa, sem esperar o
    // primeiro evento do observador (que só chega no próximo quadro pintado).
    const atual = Math.round(elemento.getBoundingClientRect().width)
    if (atual > 0) definirLargura(atual)
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(([entrada]) => {
      if (entrada) definirLargura(Math.round(entrada.contentRect.width))
    })
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [elemento])

  return [ref, largura]
}
