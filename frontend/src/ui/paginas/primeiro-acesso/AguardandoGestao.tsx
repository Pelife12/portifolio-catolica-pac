/** Conta sem usina que não é da gestão: não há o que fazer até a gestão vincular. */

import { CascaDoPrimeiroAcesso } from './CascaDoPrimeiroAcesso'

export function AguardandoGestao() {
  return (
    <CascaDoPrimeiroAcesso
      titulo="Conta ainda sem usina"
      descricao="Sua conta existe, mas ainda não está ligada a nenhuma usina. Peça ao gestor da usina para concluir o cadastro e entre novamente."
    >
      {null}
    </CascaDoPrimeiroAcesso>
  )
}
