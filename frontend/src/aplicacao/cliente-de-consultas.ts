/**
 * Configuração do React Query para um app que precisa funcionar sem rede.
 *
 * O React Query, por padrão, *pausa* consultas e mutações quando o navegador
 * avisa que ficou offline e só as retoma quando a rede volta. Para o SERCO isso
 * é o comportamento errado:
 * - a coleta precisa *falhar* sem rede, para cair na fila do IndexedDB; pausada,
 *   ela ficava "enviando" sem fim e subia direto quando a rede voltava;
 * - a leitura precisa chegar ao Service Worker, que responde com a última cópia
 *   da API; e, sem cópia, a tela deve mostrar o erro, não carregar para sempre.
 */

import { QueryCache, QueryClient } from '@tanstack/react-query'

import { chaves } from '@/aplicacao/hooks/chaves'
import { ErroDeApi } from '@/infraestrutura/http/erros'

export function criarClienteDeConsultas(): QueryClient {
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
        // Erro de negócio (4xx) não melhora com repetição; falha de rede, sim, mas
        // só vale repetir com rede: offline a repetição ficaria pausada e a tela
        // presa em "carregando".
        retry: (tentativas, erro) =>
          !(erro instanceof ErroDeApi) && tentativas < 2 && navigator.onLine,
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        // offlineFirst: a consulta é tentada mesmo sem rede, para o Service Worker
        // poder responder com a última cópia da API (leitura offline da leira).
        networkMode: 'offlineFirst',
      },
      // always: a mutação roda mesmo offline. A coleta cai na fila pelo ErroDeRede;
      // as demais mostram "sem conexão" na hora, em vez de esperar em silêncio.
      mutations: { retry: false, networkMode: 'always' },
    },
  })
  return cliente
}
