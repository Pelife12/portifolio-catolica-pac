/** Composição dos provedores da aplicação. */

import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { useState } from 'react'

import { criarClienteDeConsultas } from '@/aplicacao/cliente-de-consultas'
import { ProvedorDeDependencias, type Dependencias } from '@/aplicacao/dependencias'
import { LimiteDeErro } from '@/ui/componentes/LimiteDeErro'
import { ProvedorDeTema } from '@/ui/hooks/usar-tema'
import { Rotas } from '@/ui/rotas/rotas'

export function App({ dependencias }: { dependencias?: Dependencias }) {
  const [cliente] = useState(criarClienteDeConsultas)

  return (
    <QueryClientProvider client={cliente}>
      <ProvedorDeDependencias dependencias={dependencias}>
        <ProvedorDeTema>
          <LimiteDeErro>
            {/* Comportamentos do React Router v7 já ligados: a migração futura não muda nada. */}
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <Rotas />
            </BrowserRouter>
          </LimiteDeErro>
        </ProvedorDeTema>
      </ProvedorDeDependencias>
    </QueryClientProvider>
  )
}
