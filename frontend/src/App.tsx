/** Composição dos provedores da aplicação. */

import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { useState } from 'react'

import { ProvedorDeDependencias, type Dependencias } from '@/aplicacao/dependencias'
import { chaves } from '@/aplicacao/hooks/chaves'
import { ErroDeApi } from '@/infraestrutura/http/erros'
import { LimiteDeErro } from '@/ui/componentes/LimiteDeErro'
import { ProvedorDeTema } from '@/ui/hooks/usar-tema'
import { Rotas } from '@/ui/rotas/rotas'

function criarQueryClient(): QueryClient {
  const cliente: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      // A gestão pode redefinir a senha de quem está com o app aberto: a API
      // passa a responder 403 com a pendência, e reler o usuário faz a barreira
      // de rotas levar à etapa que falta, em vez de deixar a tela em erro.
      onError: (erro) => {
        if (erro instanceof ErroDeApi && erro.pendencia) {
          void cliente.invalidateQueries({ queryKey: chaves.usuarioAtual })
        }
      },
    }),
    defaultOptions: {
      queries: {
        // Erro de negócio (4xx) não melhora com repetição; falha de rede, sim.
        retry: (tentativas, erro) => !(erro instanceof ErroDeApi) && tentativas < 2,
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        // offlineFirst: a consulta é tentada mesmo sem rede, para o Service Worker
        // poder responder com a última cópia da API (leitura offline da leira).
        networkMode: 'offlineFirst',
      },
      mutations: { retry: false },
    },
  })
  return cliente
}

export function App({ dependencias }: { dependencias?: Dependencias }) {
  const [cliente] = useState(criarQueryClient)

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
