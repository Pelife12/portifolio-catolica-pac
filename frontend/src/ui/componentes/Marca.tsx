/**
 * Marca do SERCO.
 *
 * - LogoCompleto: emblema + nome + subtítulo, para espaços amplos (login). Tem
 *   variante para o tema escuro, com o texto verde-escuro clareado.
 * - Emblema: só o símbolo circular, para espaços pequenos (cabeçalho), onde o
 *   nome já aparece escrito ao lado e o subtítulo ficaria ilegível.
 *
 * As imagens passam pelo Vite (nome com hash): ficam em cache longo e entram no
 * cache do Service Worker como qualquer asset, funcionando offline.
 */

import emblema from '@/assets/marca/serco-emblema.webp'
import logoClaro from '@/assets/marca/serco-logo.webp'
import logoEscuro from '@/assets/marca/serco-logo-escuro.webp'
import { usarTema } from '@/ui/hooks/usar-tema'

const NOME_COMPLETO = 'SERCO · Sistema Especialista para Rastreabilidade de Compostagem Orgânica'

export function LogoCompleto({ className }: { className?: string }) {
  const { tema } = usarTema()
  return (
    <img
      className={className}
      src={tema === 'escuro' ? logoEscuro : logoClaro}
      alt={NOME_COMPLETO}
      width={680}
      height={281}
    />
  )
}

/** Decorativo por padrão: no cabeçalho o nome "SERCO" já está escrito ao lado. */
export function Emblema({ className }: { className?: string }) {
  return <img className={className} src={emblema} alt="" width={128} height={128} />
}
