import { useId, type SelectHTMLAttributes } from 'react'

export interface OpcaoDoSeletor {
  valor: string
  texto: string
}

/** Opções agrupadas sob um título (renderizadas como <optgroup>). */
export interface GrupoDoSeletor {
  rotulo: string
  opcoes: OpcaoDoSeletor[]
}

interface Props extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'children'> {
  rotulo: string
  /** Lista simples ou agrupada: com grupos, a lista longa fica escaneável. */
  opcoes: OpcaoDoSeletor[] | GrupoDoSeletor[]
  auxiliar?: string
  textoVazio?: string
}

function ehAgrupado(opcoes: Props['opcoes']): opcoes is GrupoDoSeletor[] {
  return opcoes.length > 0 && 'rotulo' in (opcoes[0] as object)
}

export function Seletor({ rotulo, opcoes, auxiliar, textoVazio, className, ...resto }: Props) {
  const id = useId()

  return (
    <div className="campo">
      <label className="rotulo" htmlFor={id}>
        {rotulo}
      </label>
      <select id={id} className={['campo__controle', className ?? ''].join(' ')} {...resto}>
        {textoVazio ? <option value="">{textoVazio}</option> : null}
        {ehAgrupado(opcoes)
          ? opcoes.map((grupo) => (
              <optgroup key={grupo.rotulo} label={grupo.rotulo}>
                {grupo.opcoes.map((opcao) => (
                  <option key={opcao.valor} value={opcao.valor}>
                    {opcao.texto}
                  </option>
                ))}
              </optgroup>
            ))
          : opcoes.map((opcao) => (
              <option key={opcao.valor} value={opcao.valor}>
                {opcao.texto}
              </option>
            ))}
      </select>
      {auxiliar ? <p className="campo__auxiliar">{auxiliar}</p> : null}
    </div>
  )
}
