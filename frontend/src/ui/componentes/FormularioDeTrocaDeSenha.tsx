import { useState } from 'react'

import { usarTrocarSenha } from '@/aplicacao/hooks/usar-sessao'
import { TAMANHO_MINIMO_DA_SENHA } from '@/dominio/acesso'
import { descreverErro } from '@/infraestrutura/http/erros'

import { Botao } from './Botao'
import { CampoDeTexto } from './CampoDeTexto'
import { FaixaDeErro } from './FaixaDeErro'

interface Props {
  textoDoBotao: string
  aoConcluir?: () => void
}

/** Troca da própria senha: usada no primeiro acesso e na tela da conta. */
export function FormularioDeTrocaDeSenha({ textoDoBotao, aoConcluir }: Props) {
  const trocar = usarTrocarSenha()
  const [nova, definirNova] = useState('')
  const [confirmacao, definirConfirmacao] = useState('')

  // Os erros só aparecem depois de o campo ter conteúdo: campo vazio não é erro ainda.
  const erroDaNova =
    nova.length > 0 && nova.length < TAMANHO_MINIMO_DA_SENHA
      ? `Use pelo menos ${TAMANHO_MINIMO_DA_SENHA} caracteres.`
      : null
  const erroDaConfirmacao =
    confirmacao.length > 0 && confirmacao !== nova ? 'As senhas não conferem.' : null

  const podeEnviar =
    nova.length >= TAMANHO_MINIMO_DA_SENHA && confirmacao === nova

  return (
    <form
      className="pilha"
      onSubmit={(evento) => {
        evento.preventDefault()
        if (!podeEnviar) return
        trocar.mutate(
          { nova_senha: nova },
          {
            onSuccess: () => {
              definirNova('')
              definirConfirmacao('')
              aoConcluir?.()
            },
          },
        )
      }}
    >
      <CampoDeTexto
        rotulo="Nova senha"
        type="password"
        autoComplete="new-password"
        required
        auxiliar={`Mínimo de ${TAMANHO_MINIMO_DA_SENHA} caracteres.`}
        erro={erroDaNova}
        value={nova}
        onChange={(evento) => definirNova(evento.target.value)}
      />
      <CampoDeTexto
        rotulo="Repita a nova senha"
        type="password"
        autoComplete="new-password"
        required
        erro={erroDaConfirmacao}
        value={confirmacao}
        onChange={(evento) => definirConfirmacao(evento.target.value)}
      />

      {trocar.isError ? (
        <FaixaDeErro titulo="Não foi possível trocar a senha">
          {descreverErro(trocar.error)}
        </FaixaDeErro>
      ) : null}
      {trocar.isSuccess && !aoConcluir ? (
        <p className="texto-ok" role="status">
          Senha trocada. Use a nova senha no próximo login.
        </p>
      ) : null}

      <Botao type="submit" grande bloco disabled={!podeEnviar} carregando={trocar.isPending}>
        {textoDoBotao}
      </Botao>
    </form>
  )
}
