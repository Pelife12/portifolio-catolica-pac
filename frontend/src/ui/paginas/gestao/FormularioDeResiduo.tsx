/** Cadastro e edição de um resíduo do catálogo da usina. */

import { useState } from 'react'

import type { CategoriaResiduo, Residuo, ResiduoCriar } from '@/aplicacao/contratos/tipos'
import { formatarNumero } from '@/dominio/formatacao'
import { ROTULO_CATEGORIA_RESIDUO } from '@/dominio/rotulos'
import { descreverErro } from '@/infraestrutura/http/erros'
import { Botao } from '@/ui/componentes/Botao'
import { CampoDeTexto } from '@/ui/componentes/CampoDeTexto'
import { FaixaDeErro } from '@/ui/componentes/FaixaDeErro'
import { Seletor } from '@/ui/componentes/Seletor'

interface Valores {
  nome: string
  categoria: CategoriaResiduo | ''
  carbono: string
  nitrogenio: string
  umidade: string
}

function valoresIniciais(residuo?: Residuo): Valores {
  if (!residuo) return { nome: '', categoria: '', carbono: '', nitrogenio: '', umidade: '' }
  return {
    nome: residuo.nome,
    categoria: residuo.categoria,
    carbono: residuo.percentual_carbono,
    nitrogenio: residuo.percentual_nitrogenio,
    umidade: residuo.teor_umidade_percentual,
  }
}

function percentual(texto: string): number | null {
  if (texto.trim() === '') return null
  const valor = Number(texto.replace(',', '.'))
  return Number.isFinite(valor) && valor >= 0 && valor <= 100 ? valor : Number.NaN
}

function erroDePercentual(texto: string, tentou: boolean): string | null {
  const valor = percentual(texto)
  if (valor === null) return tentou ? 'Obrigatório.' : null
  return Number.isNaN(valor) ? 'Entre 0 e 100.' : null
}

interface Props {
  /** Sem resíduo, é cadastro; com resíduo, edição. */
  residuo?: Residuo
  enviando: boolean
  erro: unknown
  aoEnviar: (dados: ResiduoCriar) => void
  aoCancelar: () => void
}

export function FormularioDeResiduo({ residuo, enviando, erro, aoEnviar, aoCancelar }: Props) {
  const [valores, definirValores] = useState(() => valoresIniciais(residuo))
  const [tentou, definirTentou] = useState(false)
  const mudar = (campo: keyof Valores, valor: string) => definirValores((v) => ({ ...v, [campo]: valor }))

  const carbono = percentual(valores.carbono)
  const nitrogenio = percentual(valores.nitrogenio)
  const umidade = percentual(valores.umidade)
  const valido =
    valores.nome.trim() !== '' &&
    valores.categoria !== '' &&
    [carbono, nitrogenio, umidade].every((v) => v !== null && !Number.isNaN(v))
  const relacaoCn =
    carbono !== null && nitrogenio !== null && !Number.isNaN(carbono) && nitrogenio > 0
      ? carbono / nitrogenio
      : null

  return (
    <form
      className="pilha"
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault()
        definirTentou(true)
        if (!valido || valores.categoria === '') return
        aoEnviar({
          nome: valores.nome.trim(),
          categoria: valores.categoria,
          percentual_carbono: carbono as number,
          percentual_nitrogenio: nitrogenio as number,
          teor_umidade_percentual: umidade as number,
        })
      }}
    >
      <CampoDeTexto
        rotulo="Nome"
        maxLength={150}
        erro={tentou && valores.nome.trim() === '' ? 'Informe o nome do resíduo.' : null}
        value={valores.nome}
        onChange={(evento) => mudar('nome', evento.target.value)}
      />
      <Seletor
        rotulo="Papel na mistura"
        textoVazio="Escolher…"
        value={valores.categoria}
        opcoes={(Object.keys(ROTULO_CATEGORIA_RESIDUO) as CategoriaResiduo[]).map((categoria) => ({
          valor: categoria,
          texto: ROTULO_CATEGORIA_RESIDUO[categoria],
        }))}
        onChange={(evento) => mudar('categoria', evento.target.value)}
      />
      <div className="campo-grupo__linha campo-grupo__linha--tres">
        <CampoDeTexto
          rotulo="Carbono"
          inputMode="decimal"
          numerico
          sufixo="%"
          erro={erroDePercentual(valores.carbono, tentou)}
          value={valores.carbono}
          onChange={(evento) => mudar('carbono', evento.target.value)}
        />
        <CampoDeTexto
          rotulo="Nitrogênio"
          inputMode="decimal"
          numerico
          sufixo="%"
          erro={erroDePercentual(valores.nitrogenio, tentou)}
          value={valores.nitrogenio}
          onChange={(evento) => mudar('nitrogenio', evento.target.value)}
        />
        <CampoDeTexto
          rotulo="Umidade"
          inputMode="decimal"
          numerico
          sufixo="%"
          erro={erroDePercentual(valores.umidade, tentou)}
          value={valores.umidade}
          onChange={(evento) => mudar('umidade', evento.target.value)}
        />
      </div>
      <p className="campo__auxiliar">
        Teores em base seca, exceto a umidade.
        {relacaoCn !== null ? ` C/N do resíduo: ${formatarNumero(relacaoCn, 1)}.` : ''}
        {residuo ? ' Leiras já montadas mantêm os valores da época.' : ''}
      </p>

      {erro ? <FaixaDeErro titulo="Não foi possível salvar">{descreverErro(erro)}</FaixaDeErro> : null}

      <div className="linha linha--envolver">
        <Botao type="submit" carregando={enviando} textoCarregando="Salvando…">
          {residuo ? 'Salvar alterações' : 'Cadastrar resíduo'}
        </Botao>
        <Botao variante="texto" onClick={aoCancelar}>
          Cancelar
        </Botao>
      </div>
    </form>
  )
}
