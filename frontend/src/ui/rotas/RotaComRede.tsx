import { Link, Outlet } from 'react-router-dom'

import { EstadoVazio } from '@/ui/componentes/EstadoVazio'
import { usarStatusDeRede } from '@/ui/hooks/usar-status-de-rede'

import { CAMINHOS } from './caminhos'

/**
 * Telas que dependem do servidor. Sem rede só a aferição funciona (RF05): as
 * demais são bloqueadas com o motivo, em vez de abrir pela metade ou com dado velho.
 *
 * A tela fica montada e escondida, não desmontada: se a rede cair no meio de um
 * cadastro, o que foi digitado continua lá quando ela voltar.
 */
export function RotaComRede() {
  const online = usarStatusDeRede()

  return (
    <>
      {online ? null : (
        <section role="alert">
          <EstadoVazio
            icone="alerta"
            titulo="Indisponível sem internet"
            acao={
              <Link className="botao" to={CAMINHOS.leiras}>
                Registrar aferição
              </Link>
            }
          >
            Não é possível cadastrar nem visualizar esta tela offline. Sem internet, você pode
            somente registrar aferições nas leiras já cadastradas.
          </EstadoVazio>
        </section>
      )}
      <div hidden={!online}>
        <Outlet />
      </div>
    </>
  )
}
