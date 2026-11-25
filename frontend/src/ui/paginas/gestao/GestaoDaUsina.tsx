/** Edição dos dados da usina (a única desta instalação). */

import { useEffect, useMemo, useState } from 'react'

import { usarAtualizarUsina, usarUsina } from '@/aplicacao/hooks/usar-gestao'
import { descreverErro } from '@/infraestrutura/http/erros'
import { Botao } from '@/ui/componentes/Botao'
import {
  CamposDaUsina,
  usinaEmBranco,
  usinaParaEdicao,
  usinaParaEnvio,
  validarUsina,
} from '@/ui/componentes/CamposDaUsina'
import { Cartao } from '@/ui/componentes/Cartao'
import { Esqueleto } from '@/ui/componentes/Carregando'
import { FaixaDeErro } from '@/ui/componentes/FaixaDeErro'

export function GestaoDaUsina() {
  const usina = usarUsina()
  const atualizar = usarAtualizarUsina()

  const [valores, definirValores] = useState(usinaEmBranco)
  const [tentouEnviar, definirTentouEnviar] = useState(false)

  // Preenche com o que está gravado (e de novo depois de salvar).
  useEffect(() => {
    if (usina.data) definirValores(usinaParaEdicao(usina.data))
  }, [usina.data])

  const erros = useMemo(() => (tentouEnviar ? validarUsina(valores) : {}), [tentouEnviar, valores])
  const alterado =
    usina.data !== undefined &&
    JSON.stringify(usinaParaEdicao(usina.data)) !== JSON.stringify(valores)

  if (usina.isPending) return <Esqueleto altura={420} />
  if (usina.isError) {
    return (
      <FaixaDeErro
        titulo="Não foi possível carregar a usina"
        acoes={[{ texto: 'Tentar de novo', ao: () => void usina.refetch() }]}
      >
        {descreverErro(usina.error)}
      </FaixaDeErro>
    )
  }

  return (
    <form
      className="pagina-estreita pilha"
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault()
        definirTentouEnviar(true)
        if (Object.keys(validarUsina(valores)).length > 0) return
        atualizar.mutate(usinaParaEnvio(valores), { onSuccess: () => definirTentouEnviar(false) })
      }}
    >
      <Cartao>
        <CamposDaUsina valores={valores} aoMudar={definirValores} erros={erros} />
      </Cartao>

      {atualizar.isError ? (
        <FaixaDeErro titulo="Não foi possível salvar">{descreverErro(atualizar.error)}</FaixaDeErro>
      ) : null}
      {atualizar.isSuccess && !alterado ? (
        <p className="texto-ok" role="status">
          Dados da usina salvos.
        </p>
      ) : null}

      <div className="linha linha--envolver">
        <Botao type="submit" disabled={!alterado} carregando={atualizar.isPending} textoCarregando="Salvando…">
          Salvar alterações
        </Botao>
        {alterado ? (
          <Botao variante="texto" onClick={() => usina.data && definirValores(usinaParaEdicao(usina.data))}>
            Descartar
          </Botao>
        ) : null}
      </div>
    </form>
  )
}
