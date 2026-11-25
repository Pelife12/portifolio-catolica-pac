import type { ReactNode } from 'react'

import { usarSair } from '@/aplicacao/hooks/usar-sessao'
import { AlternadorDeTema } from '@/ui/componentes/AlternadorDeTema'
import { Icone } from '@/ui/componentes/Icone'
import { Emblema } from '@/ui/componentes/Marca'

interface Props {
  /** Etapa atual e total, quando há mais de uma (gestor inicial: senha e usina). */
  passo?: { atual: number; total: number }
  titulo: string
  descricao: ReactNode
  /** Caixa larga para formulários com lista (cadastro da usina). */
  larga?: boolean
  children: ReactNode
}

/**
 * Moldura do primeiro acesso: fora da casca do app, sem navegação, porque nada
 * mais funciona antes destas etapas. Sair continua sempre à mão.
 */
export function CascaDoPrimeiroAcesso({ passo, titulo, descricao, larga = false, children }: Props) {
  const sair = usarSair()

  return (
    <div className="casca-auth">
      <div className={`casca-auth__caixa${larga ? ' casca-auth__caixa--larga' : ''} pilha`}>
        <div className="primeiro-acesso__topo">
          <div className="linha">
            <Emblema className="primeiro-acesso__emblema" />
            <span className="primeiro-acesso__marca">SERCO</span>
          </div>
          <div className="linha">
            <AlternadorDeTema />
            <button
              type="button"
              className="botao botao--secundario botao--icone"
              onClick={sair}
              aria-label="Sair da conta"
              title="Sair"
            >
              <Icone nome="sair" tamanho={18} />
            </button>
          </div>
        </div>

        <div className="pilha pilha--curta">
          {passo && passo.total > 1 ? (
            <p className="primeiro-acesso__passo">
              Etapa {passo.atual} de {passo.total}
            </p>
          ) : null}
          <h1 className="primeiro-acesso__titulo">{titulo}</h1>
          <p className="texto-secundario">{descricao}</p>
        </div>

        {children}
      </div>
    </div>
  )
}
