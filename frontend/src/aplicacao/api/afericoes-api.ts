/** Chamadas de aferição (RF02 + RNF01). */

import type { Afericao, AfericaoCriar } from '@/aplicacao/contratos/tipos'
import type { ClienteHttp } from '@/infraestrutura/http/cliente-http'

/** Teto de uma consulta; lista deste tamanho pode estar cortada. */
export const LIMITE_DE_AFERICOES = 200

/**
 * Sem resposta neste prazo a coleta vai para a fila: o operador está em pé no
 * pátio. É seguro desistir cedo porque o reenvio é idempotente (id_cliente).
 */
const PRAZO_DO_REGISTRO_MS = 8_000

export class AfericoesApi {
  constructor(private readonly http: ClienteHttp) {}

  /**
   * Registra a coleta. A API responde 201 quando cria e 200 quando o
   * `id_cliente` já existia — nos dois casos o corpo é a aferição, o que torna
   * o reenvio seguro (idempotência da sincronização offline).
   */
  registrar(dados: AfericaoCriar): Promise<Afericao> {
    return this.http.requisitar<Afericao>('/afericoes', {
      metodo: 'POST',
      corpo: dados,
      timeoutMs: PRAZO_DO_REGISTRO_MS,
    })
  }

  listar(leiraId?: string, limite = LIMITE_DE_AFERICOES): Promise<Afericao[]> {
    return this.http.requisitar<Afericao[]>('/afericoes', {
      parametros: { leira_id: leiraId, limite },
    })
  }
}
