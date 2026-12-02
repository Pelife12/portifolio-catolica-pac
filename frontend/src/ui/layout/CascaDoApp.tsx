/**
 * Casca das telas autenticadas: cabeçalho, aviso de rede e navegação.
 *
 * A navegação fica embaixo no celular (alcance do polegar) e migra para o topo
 * no desktop — a decisão é só de CSS, o HTML é o mesmo.
 */

import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'

import { usarAlertas } from '@/aplicacao/hooks/usar-alertas'
import { usarFila, usarSincronizacaoAutomatica } from '@/aplicacao/hooks/usar-fila'
import { usarSair, usarUsuarioAtual } from '@/aplicacao/hooks/usar-sessao'
import { ehGestao } from '@/dominio/acesso'
import { ROTULO_PAPEL } from '@/dominio/rotulos'
import { AlternadorDeTema } from '@/ui/componentes/AlternadorDeTema'
import { AvisoDeNovaVersao } from '@/ui/componentes/AvisoDeNovaVersao'
import { Icone, type NomeDoIcone } from '@/ui/componentes/Icone'
import { Emblema } from '@/ui/componentes/Marca'
import { usarStatusDeRede } from '@/ui/hooks/usar-status-de-rede'
import { CAMINHOS } from '@/ui/rotas/caminhos'

interface Aba {
  para: string
  texto: string
  icone: NomeDoIcone
}

const ABAS: Aba[] = [
  { para: CAMINHOS.leiras, texto: 'Leiras', icone: 'leira' },
  { para: CAMINHOS.painel, texto: 'Painel', icone: 'painel' },
  { para: CAMINHOS.alertas, texto: 'Alertas', icone: 'alertas' },
  { para: CAMINHOS.fila, texto: 'Fila', icone: 'recarregar' },
]

/** Só para a gestão; a rota também é barrada para o operador. */
const ABA_DE_GESTAO: Aba = { para: CAMINHOS.gestao, texto: 'Gestão', icone: 'gestao' }

export function CascaDoApp() {
  const { data: usuario } = usarUsuarioAtual()
  const online = usarStatusDeRede()
  const sair = usarSair()
  const { pathname } = useLocation()
  const abas = ehGestao(usuario?.papel) ? [...ABAS, ABA_DE_GESTAO] : ABAS

  // Marcador da aba: só alertas abertos entram, senão vira ruído permanente.
  const { data: alertasAbertos } = usarAlertas({ status: 'aberto' })
  // Indicador de sincronização (29/10): coletas que ainda estão só no aparelho.
  const { data: fila } = usarFila()
  const enviadasAgora = usarSincronizacaoAutomatica()
  const marcadores: Record<string, number> = {
    [CAMINHOS.alertas]: alertasAbertos?.length ?? 0,
    // Pendentes e recusadas: as duas pedem atenção do operador.
    [CAMINHOS.fila]: fila?.length ?? 0,
  }

  return (
    <div className="casca">
      <header className="casca__topo">
        <div className="casca__identidade">
          <Emblema className="casca__emblema" />
          <div className="casca__titulo">
            <h1>SERCO</h1>
            <p className="casca__subtitulo">
              {usuario ? `${usuario.nome} · ${ROTULO_PAPEL[usuario.papel]}` : 'Carregando sessão…'}
            </p>
          </div>
        </div>

        {/* Mesma navegação: no celular é fixada no rodapé (CSS), no desktop fica na linha do topo. */}
        <nav className="casca__navegacao" aria-label="Seções do aplicativo">
          {abas.map((aba) => (
            <NavLink
              key={aba.para}
              to={aba.para}
              className="casca__aba"
              // A aba de leiras segue ativa nas telas filhas (histórico, coleta).
              aria-current={pathname.startsWith(aba.para) ? 'page' : undefined}
            >
              <span style={{ position: 'relative' }}>
                <Icone nome={aba.icone} tamanho={20} />
                {(marcadores[aba.para] ?? 0) > 0 ? (
                  <span
                    className={`casca__aba__marcador${
                      aba.para === CAMINHOS.fila ? ' casca__aba__marcador--atencao' : ''
                    }`}
                  >
                    {marcadores[aba.para]}
                  </span>
                ) : null}
              </span>
              {aba.texto}
            </NavLink>
          ))}
        </nav>

        <AlternadorDeTema />
        <Link
          to={CAMINHOS.conta}
          className="botao botao--secundario botao--icone"
          aria-label="Minha conta"
          title="Minha conta"
          aria-current={pathname === CAMINHOS.conta ? 'page' : undefined}
        >
          <Icone nome="conta" tamanho={18} />
        </Link>
        <button
          type="button"
          className="botao botao--secundario botao--icone"
          onClick={sair}
          // Sem rede não dá para entrar de novo: sair impediria as próximas coletas.
          disabled={!online}
          aria-label="Sair da conta"
          title={online ? 'Sair' : 'Sair (precisa de internet)'}
        >
          <Icone nome="sair" tamanho={18} />
        </button>
      </header>

      <AvisoDeNovaVersao />

      {!online ? (
        <p className="faixa-offline" role="status">
          <Icone nome="alerta" tamanho={14} />
          Sem internet · só o registro de aferições está disponível
        </p>
      ) : null}

      {enviadasAgora > 0 ? (
        <p className="faixa-offline faixa-offline--enviada" role="status">
          <Icone nome="confirmado" tamanho={14} />
          {enviadasAgora === 1
            ? '1 aferição da fila foi enviada ao servidor'
            : `${enviadasAgora} aferições da fila foram enviadas ao servidor`}
        </p>
      ) : null}

      <main className="casca__conteudo">
        <Outlet />
      </main>
    </div>
  )
}
