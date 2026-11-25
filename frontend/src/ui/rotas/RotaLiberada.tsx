import { Navigate, Outlet } from 'react-router-dom'

import { usarUsuarioAtual } from '@/aplicacao/hooks/usar-sessao'
import { etapaPendente, type EtapaPendente } from '@/dominio/acesso'
import { Esqueleto } from '@/ui/componentes/Carregando'
import { AguardandoGestao } from '@/ui/paginas/primeiro-acesso/AguardandoGestao'

import { CAMINHOS } from './caminhos'

export const CAMINHO_DA_ETAPA: Record<Exclude<EtapaPendente, 'sem_usina'>, string> = {
  troca_de_senha: CAMINHOS.primeiroAcessoSenha,
  usina: CAMINHOS.primeiroAcessoUsina,
}

/**
 * Barreira do primeiro acesso: com senha provisória ou sem usina, o usuário vai
 * para a etapa que falta antes de qualquer tela de trabalho. A API recusa as
 * mesmas rotas (403 com a pendência); aqui é só para não mostrar tela quebrada.
 *
 * Sem rede e sem cópia do usuário, as telas seguem: o pátio não pode travar por
 * causa da consulta de perfil, e a API continua barrando o que for indevido.
 */
export function RotaLiberada() {
  const { data: usuario, isPending, isError } = usarUsuarioAtual()

  if (isPending && !isError) {
    return (
      <div className="casca-auth" aria-busy="true">
        <div className="casca-auth__caixa pilha">
          <Esqueleto altura={48} />
          <Esqueleto altura={160} />
        </div>
      </div>
    )
  }

  const etapa = usuario ? etapaPendente(usuario) : null
  if (etapa === 'sem_usina') return <AguardandoGestao />
  if (etapa) return <Navigate to={CAMINHO_DA_ETAPA[etapa]} replace />

  return <Outlet />
}
