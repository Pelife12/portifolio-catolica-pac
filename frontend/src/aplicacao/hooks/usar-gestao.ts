/** Primeiro acesso, dados da usina e usuários. */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type {
  ResiduoPadrao,
  Usina,
  UsinaAtualizar,
  UsinaInicial,
  Usuario,
  UsuarioAtualizar,
  UsuarioCriar,
} from '@/aplicacao/contratos/tipos'
import { usarDependencias } from '@/aplicacao/dependencias'

import { chaves } from './chaves'

// ---------------------------------------------------------------- primeiro acesso
export function usarResiduosPadrao() {
  const { gestao } = usarDependencias()
  return useQuery<ResiduoPadrao[]>({
    queryKey: chaves.residuosPadrao,
    queryFn: () => gestao.residuosPadrao(),
    staleTime: Infinity,
  })
}

export function usarConfigurarUsina() {
  const { gestao } = usarDependencias()
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: (dados: UsinaInicial) => gestao.configurarUsina(dados),
    onSuccess: async (usina) => {
      cliente.setQueryData(chaves.usina, usina)
      // O gestor agora tem usina: a barreira de rotas libera o app.
      await cliente.invalidateQueries({ queryKey: chaves.usuarioAtual })
      await cliente.invalidateQueries({ queryKey: chaves.residuos })
    },
  })
}

// -------------------------------------------------------------------------- usina
export function usarUsina() {
  const { gestao } = usarDependencias()
  return useQuery<Usina>({ queryKey: chaves.usina, queryFn: () => gestao.obterUsina() })
}

export function usarAtualizarUsina() {
  const { gestao } = usarDependencias()
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: (dados: UsinaAtualizar) => gestao.atualizarUsina(dados),
    onSuccess: (usina) => cliente.setQueryData(chaves.usina, usina),
  })
}

// ----------------------------------------------------------------------- usuários
export function usarUsuarios() {
  const { gestao } = usarDependencias()
  return useQuery<Usuario[]>({
    queryKey: chaves.usuarios,
    queryFn: () => gestao.listarUsuarios(),
  })
}

function usarInvalidarUsuarios() {
  const cliente = useQueryClient()
  return async () => {
    await cliente.invalidateQueries({ queryKey: chaves.usuarios })
    // O próprio gestor pode ter editado o nome ou o e-mail dele.
    await cliente.invalidateQueries({ queryKey: chaves.usuarioAtual })
  }
}

export function usarCriarUsuario() {
  const { gestao } = usarDependencias()
  const invalidar = usarInvalidarUsuarios()
  return useMutation({
    mutationFn: (dados: UsuarioCriar) => gestao.criarUsuario(dados),
    onSuccess: invalidar,
  })
}

export function usarAtualizarUsuario() {
  const { gestao } = usarDependencias()
  const invalidar = usarInvalidarUsuarios()
  return useMutation({
    mutationFn: ({ id, dados }: { id: string; dados: UsuarioAtualizar }) =>
      gestao.atualizarUsuario(id, dados),
    onSuccess: invalidar,
  })
}

export function usarRedefinirSenha() {
  const { gestao } = usarDependencias()
  const invalidar = usarInvalidarUsuarios()
  return useMutation({
    mutationFn: ({ id, senha }: { id: string; senha: string }) => gestao.redefinirSenha(id, senha),
    onSuccess: invalidar,
  })
}
