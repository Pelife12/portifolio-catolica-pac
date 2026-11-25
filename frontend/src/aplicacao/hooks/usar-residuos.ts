/** Resíduos da usina: consulta por situação e as ações da gestão sobre o catálogo. */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { TransicaoDoResiduo } from '@/aplicacao/api/residuos-api'
import type {
  FiltroDeResiduos,
  Residuo,
  ResiduoAtualizar,
  ResiduoCriar,
} from '@/aplicacao/contratos/tipos'
import { usarDependencias } from '@/aplicacao/dependencias'

import { chaves } from './chaves'

/**
 * Sem argumento, os ativos: é o que a montagem de leira oferece. O catálogo
 * muda pouco no dia a dia, então o cache é longo; as ações da gestão invalidam.
 */
export function usarResiduos(situacao: FiltroDeResiduos = 'ativos') {
  const { residuos } = usarDependencias()
  return useQuery<Residuo[]>({
    queryKey: chaves.residuosPorSituacao(situacao),
    queryFn: () => residuos.listar(situacao),
    staleTime: 30 * 60 * 1000,
  })
}

/** Qualquer mudança mexe em mais de uma lista (ativos, inativos, lixeira). */
function usarInvalidarResiduos() {
  const cliente = useQueryClient()
  return () => cliente.invalidateQueries({ queryKey: chaves.residuos })
}

export function usarCriarResiduo() {
  const { residuos } = usarDependencias()
  const invalidar = usarInvalidarResiduos()
  return useMutation({
    mutationFn: (dados: ResiduoCriar) => residuos.criar(dados),
    onSuccess: invalidar,
  })
}

export function usarAtualizarResiduo() {
  const { residuos } = usarDependencias()
  const invalidar = usarInvalidarResiduos()
  return useMutation({
    mutationFn: ({ id, dados }: { id: string; dados: ResiduoAtualizar }) =>
      residuos.atualizar(id, dados),
    onSuccess: invalidar,
  })
}

export function usarTransicionarResiduo() {
  const { residuos } = usarDependencias()
  const invalidar = usarInvalidarResiduos()
  return useMutation({
    mutationFn: ({ id, acao }: { id: string; acao: TransicaoDoResiduo }) =>
      residuos.transicionar(id, acao),
    onSuccess: invalidar,
  })
}

export function usarExcluirResiduo() {
  const { residuos } = usarDependencias()
  const invalidar = usarInvalidarResiduos()
  return useMutation({
    mutationFn: (id: string) => residuos.excluirDefinitivamente(id),
    onSuccess: invalidar,
  })
}
