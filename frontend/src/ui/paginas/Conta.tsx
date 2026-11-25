/** Dados da própria conta e troca de senha. */

import { usarUsina } from '@/aplicacao/hooks/usar-gestao'
import { usarUsuarioAtual } from '@/aplicacao/hooks/usar-sessao'
import { ROTULO_PAPEL } from '@/dominio/rotulos'
import { Cartao } from '@/ui/componentes/Cartao'
import { Esqueleto } from '@/ui/componentes/Carregando'
import { FormularioDeTrocaDeSenha } from '@/ui/componentes/FormularioDeTrocaDeSenha'

export function Conta() {
  const { data: usuario } = usarUsuarioAtual()
  const { data: usina } = usarUsina()

  return (
    <section className="pagina-estreita">
      <div className="pagina__cabecalho">
        <div>
          <h1>Minha conta</h1>
          <p className="texto-secundario">
            Nome, e-mail e perfil são alterados pela gestão da usina.
          </p>
        </div>
      </div>

      <div className="pilha">
        <Cartao>
          {usuario ? (
            <dl className="ficha">
              <div>
                <dt>Nome</dt>
                <dd>{usuario.nome}</dd>
              </div>
              <div>
                <dt>E-mail</dt>
                <dd>{usuario.email}</dd>
              </div>
              <div>
                <dt>Perfil</dt>
                <dd>{ROTULO_PAPEL[usuario.papel]}</dd>
              </div>
              <div>
                <dt>Usina</dt>
                <dd>{usina?.nome ?? '—'}</dd>
              </div>
            </dl>
          ) : (
            <Esqueleto altura={120} />
          )}
        </Cartao>

        <Cartao>
          <h2 className="secao-titulo" style={{ marginBottom: 'var(--esp-4)' }}>
            Trocar senha
          </h2>
          <FormularioDeTrocaDeSenha textoDoBotao="Trocar senha" />
        </Cartao>
      </div>
    </section>
  )
}
