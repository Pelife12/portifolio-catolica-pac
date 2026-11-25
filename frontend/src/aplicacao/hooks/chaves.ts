/** Chaves do React Query em um só lugar, para invalidação consistente. */

export const chaves = {
  usuarioAtual: ['usuario-atual'] as const,
  leiras: (usinaId?: string) => ['leiras', usinaId ?? 'todas'] as const,
  leira: (leiraId: string) => ['leira', leiraId] as const,
  composicao: (leiraId: string) => ['leira', leiraId, 'composicao'] as const,
  /** Prefixo comum: invalidar `residuos` atualiza todas as situações de uma vez. */
  residuos: ['residuos'] as const,
  residuosPorSituacao: (situacao: string) => ['residuos', situacao] as const,
  residuosPadrao: ['residuos-padrao'] as const,
  usina: ['usina'] as const,
  usuarios: ['usuarios'] as const,
  fila: ['fila-de-afericoes'] as const,
  afericoes: (leiraId?: string) => ['afericoes', leiraId ?? 'todas'] as const,
  alertas: (leiraId?: string, status?: string) =>
    ['alertas', leiraId ?? 'todas', status ?? 'todos'] as const,
}
