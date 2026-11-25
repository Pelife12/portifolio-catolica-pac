/** Primeiro acesso, etapa 1: a senha provisória não serve para o dia a dia. */

import { Navigate } from 'react-router-dom'

import { usarUsuarioAtual } from '@/aplicacao/hooks/usar-sessao'
import { etapaPendente } from '@/dominio/acesso'
import { Cartao } from '@/ui/componentes/Cartao'
import { Esqueleto } from '@/ui/componentes/Carregando'
import { FormularioDeTrocaDeSenha } from '@/ui/componentes/FormularioDeTrocaDeSenha'
import { CAMINHOS } from '@/ui/rotas/caminhos'

import { CascaDoPrimeiroAcesso } from './CascaDoPrimeiroAcesso'

export function TrocaDeSenhaProvisoria() {
  const { data: usuario } = usarUsuarioAtual()

  // Senha já trocada: segue para o que faltar (a usina) ou para o pátio.
  if (usuario && !usuario.troca_de_senha_obrigatoria) {
    const proxima = etapaPendente(usuario)
    return <Navigate to={proxima === 'usina' ? CAMINHOS.primeiroAcessoUsina : CAMINHOS.leiras} replace />
  }

  // O gestor inicial ainda cadastra a usina depois; os demais só trocam a senha.
  const total = usuario && usuario.usina_id === null ? 2 : 1

  return (
    <CascaDoPrimeiroAcesso
      passo={{ atual: 1, total }}
      titulo="Crie a sua senha"
      descricao={
        usuario ? (
          <>
            Olá, {usuario.nome}. Você entrou com uma senha provisória; troque por uma senha só
            sua para continuar.
          </>
        ) : (
          'Você entrou com uma senha provisória; troque por uma senha só sua para continuar.'
        )
      }
    >
      <Cartao>
        {usuario ? (
          <FormularioDeTrocaDeSenha
            textoDoBotao={total > 1 ? 'Trocar senha e continuar' : 'Trocar senha e entrar'}
            // O redirecionamento acontece acima, quando o usuário recarregado
            // já não tiver a troca pendente.
            aoConcluir={() => undefined}
          />
        ) : (
          <Esqueleto altura={240} />
        )}
      </Cartao>
    </CascaDoPrimeiroAcesso>
  )
}
