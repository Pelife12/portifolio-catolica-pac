/** Resíduos da usina: catálogo usado no traço, com ciclo de vida e lixeira. */

import type {
  FiltroDeResiduos,
  Residuo,
  ResiduoAtualizar,
  ResiduoCriar,
} from '@/aplicacao/contratos/tipos'
import type { ClienteHttp } from '@/infraestrutura/http/cliente-http'

export class ResiduosApi {
  constructor(private readonly http: ClienteHttp) {}

  /** Sem filtro, só os ativos: é o que a montagem de leira pode usar. */
  listar(situacao: FiltroDeResiduos = 'ativos'): Promise<Residuo[]> {
    return this.http.requisitar<Residuo[]>('/residuos', {
      parametros: { situacao, limite: 500 },
    })
  }

  criar(dados: ResiduoCriar): Promise<Residuo> {
    return this.http.requisitar<Residuo>('/residuos', { metodo: 'POST', corpo: dados })
  }

  atualizar(residuoId: string, dados: ResiduoAtualizar): Promise<Residuo> {
    return this.http.requisitar<Residuo>(`/residuos/${residuoId}`, {
      metodo: 'PATCH',
      corpo: dados,
    })
  }

  /** Transições do ciclo de vida, cada uma uma rota própria (e um registro de auditoria). */
  transicionar(residuoId: string, acao: TransicaoDoResiduo): Promise<Residuo> {
    return this.http.requisitar<Residuo>(`/residuos/${residuoId}/${acao}`, { metodo: 'POST' })
  }

  /** Sem volta. A API só aceita para resíduos que já estão na lixeira. */
  excluirDefinitivamente(residuoId: string): Promise<void> {
    return this.http.requisitar<void>(`/residuos/${residuoId}`, { metodo: 'DELETE' })
  }
}

export type TransicaoDoResiduo = 'desativar' | 'reativar' | 'lixeira' | 'restaurar'
