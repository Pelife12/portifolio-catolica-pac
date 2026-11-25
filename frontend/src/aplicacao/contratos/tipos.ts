/**
 * Contratos da API v1 espelhados dos DTOs Pydantic do backend.
 *
 * Os campos `Decimal` do Pydantic chegam como string no JSON (o Pydantic
 * serializa Decimal como string para não perder precisão), por isso os valores
 * numéricos vindos da API são tipados como `string` e convertidos na borda.
 */

// As enumerações são vocabulário de negócio e moram no domínio; os contratos
// apenas as reexportam para quem consome a API.
export type {
  CategoriaResiduo,
  PapelUsuario,
  SeveridadeAlerta,
  StatusAlerta,
  StatusLeira,
  TipoAlerta,
} from '@/dominio/enums'

import type {
  CategoriaResiduo,
  PapelUsuario,
  SeveridadeAlerta,
  StatusAlerta,
  StatusLeira,
  TipoAlerta,
} from '@/dominio/enums'

export interface Token {
  access_token: string
  token_type: string
  expira_em_segundos: number
}

export interface Usuario {
  id: string
  /** Nulo só para o gestor inicial, até ele cadastrar a usina no primeiro acesso. */
  usina_id: string | null
  nome: string
  email: string
  papel: PapelUsuario
  ativo: boolean
  /** Senha provisória (gestor inicial ou criada/redefinida pela gestão). */
  troca_de_senha_obrigatoria: boolean
  criado_em: string
  atualizado_em: string
}

/** A usina é sempre a de quem cria: a instalação atende uma usina só. */
export interface UsuarioCriar {
  nome: string
  email: string
  senha_provisoria: string
  papel: PapelUsuario
}

export interface UsuarioAtualizar {
  nome?: string
  email?: string
  papel?: PapelUsuario
  ativo?: boolean
}

export interface TrocarSenha {
  nova_senha: string
}

export interface Usina {
  id: string
  nome: string
  cnpj: string | null
  endereco: string | null
  latitude: string | null
  longitude: string | null
  ativa: boolean
  criado_em: string
  atualizado_em: string
}

export interface UsinaAtualizar {
  nome?: string
  cnpj?: string | null
  endereco?: string | null
  latitude?: number | null
  longitude?: number | null
}

/** Cadastro do primeiro acesso: dados da usina e os resíduos padrão escolhidos. */
export interface UsinaInicial extends UsinaAtualizar {
  nome: string
  residuos_padrao: string[]
}

/** Ciclo de vida: ativo ⇄ inativo; qualquer um → lixeira → restaurado ou excluído. */
export type SituacaoDoResiduo = 'ativo' | 'inativo' | 'lixeira'

/** Filtro da listagem (plural, como a API recebe). */
export type FiltroDeResiduos = 'ativos' | 'inativos' | 'lixeira' | 'todos'

export interface Residuo {
  id: string
  nome: string
  categoria: CategoriaResiduo
  percentual_carbono: string
  percentual_nitrogenio: string
  teor_umidade_percentual: string
  ativo: boolean
  excluido_em: string | null
  situacao: SituacaoDoResiduo
  criado_em: string
  atualizado_em: string
}

export interface ResiduoCriar {
  nome: string
  categoria: CategoriaResiduo
  percentual_carbono: number
  percentual_nitrogenio: number
  teor_umidade_percentual: number
}

export type ResiduoAtualizar = Partial<ResiduoCriar>

/** Item do catálogo oferecido no primeiro acesso (ainda não pertence à usina). */
export interface ResiduoPadrao {
  nome: string
  categoria: CategoriaResiduo
  percentual_carbono: string
  percentual_nitrogenio: string
  teor_umidade_percentual: string
}

export interface Leira {
  id: string
  usina_id: string
  codigo: string
  data_montagem: string
  status: StatusLeira
  latitude: string | null
  longitude: string | null
  relacao_cn_inicial: string | null
  umidade_inicial_percentual: string | null
  massa_total_kg: string | null
  observacoes: string | null
  criado_por_id: string | null
  criado_em: string
  atualizado_em: string
}

export interface LeiraCriar {
  usina_id: string
  codigo: string
  data_montagem: string
  latitude?: number | null
  longitude?: number | null
  observacoes?: string | null
}

export interface ItemDeComposicao {
  residuo_id: string
  massa_kg: number
}

export interface ResultadoDoTraco {
  massa_total_kg: string
  massa_seca_kg: string
  carbono_total_kg: string
  nitrogenio_total_kg: string
  relacao_cn: string
  umidade_percentual: string
  cn_dentro_do_ideal: boolean
  umidade_dentro_do_ideal: boolean
}

/**
 * Item da composição gravada. Guarda uma cópia do resíduo como ele era na
 * montagem: editar ou excluir o resíduo depois não muda a leira nem o laudo.
 */
export interface ItemDaComposicaoSalva {
  /** Nulo quando o resíduo foi excluído definitivamente. */
  residuo_id: string | null
  residuo_nome: string
  percentual_carbono: string
  percentual_nitrogenio: string
  teor_umidade_percentual: string
  massa_kg: string
}

export interface Afericao {
  id: string
  leira_id: string
  usuario_id: string
  temperatura_celsius: string
  umidade_percentual: string | null
  registrado_em: string
  latitude: string
  longitude: string
  id_cliente: string | null
  sincronizado_em: string
}

export interface AfericaoCriar {
  leira_id: string
  temperatura_celsius: number
  umidade_percentual?: number | null
  /** ISO 8601 COM fuso — a API recusa timestamp sem timezone (RNF01). */
  registrado_em: string
  latitude: number
  longitude: number
  /** UUID gerado no aparelho: idempotência da sincronização offline. */
  id_cliente: string
}

export interface Alerta {
  id: string
  leira_id: string
  afericao_id: string | null
  tipo: TipoAlerta
  severidade: SeveridadeAlerta
  status: StatusAlerta
  mensagem: string
  detectado_em: string
  reconhecido_por_id: string | null
  reconhecido_em: string | null
  criado_em: string
  atualizado_em: string
}

/** Corpo de erro padronizado pelo error_handlers.py do backend. */
export interface CorpoDeErro {
  erro: string
  mensagem: string
  /** Só no erro ConfiguracaoPendente: o que falta antes de usar o sistema. */
  pendencia?: Pendencia
}

export type Pendencia = 'troca_de_senha' | 'usina'
