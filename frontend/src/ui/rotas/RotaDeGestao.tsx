import { Navigate, Outlet } from 'react-router-dom'

import { usarUsuarioAtual } from '@/aplicacao/hooks/usar-sessao'
import { ehGestao } from '@/dominio/acesso'

import { CAMINHOS } from './caminhos'

/** Telas de gestão: operador que digitar o endereço volta para as leiras. */
export function RotaDeGestao() {
  const { data: usuario } = usarUsuarioAtual()
  if (usuario && !ehGestao(usuario.papel)) return <Navigate to={CAMINHOS.leiras} replace />
  return <Outlet />
}
