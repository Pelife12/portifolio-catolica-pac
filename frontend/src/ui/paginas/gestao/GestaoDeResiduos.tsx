/**
 * Catálogo de resíduos da usina.
 *
 * Ciclo de vida: ativo ⇄ inativo (some da montagem de leira, mas volta quando
 * quiser); qualquer um vai para a lixeira, de onde é restaurado ao estado
 * anterior ou excluído de vez. Excluir de vez não tem volta, por isso só existe
 * dentro da lixeira e pede confirmação. Leiras já montadas guardam uma cópia
 * dos valores e não são afetadas por nada disso.
 */

import { useState } from 'react'

import type { FiltroDeResiduos, Residuo } from '@/aplicacao/contratos/tipos'
import {
  usarAtualizarResiduo,
  usarCriarResiduo,
  usarExcluirResiduo,
  usarResiduos,
  usarTransicionarResiduo,
} from '@/aplicacao/hooks/usar-residuos'
import { formatarData, formatarNumero } from '@/dominio/formatacao'
import { ROTULO_CATEGORIA_RESIDUO } from '@/dominio/rotulos'
import { descreverErro } from '@/infraestrutura/http/erros'
import { Botao } from '@/ui/componentes/Botao'
import { Cartao } from '@/ui/componentes/Cartao'
import { ListaEsqueleto } from '@/ui/componentes/Carregando'
import { EstadoVazio } from '@/ui/componentes/EstadoVazio'
import { FaixaDeErro } from '@/ui/componentes/FaixaDeErro'
import { Selo } from '@/ui/componentes/Selo'

import { FormularioDeResiduo } from './FormularioDeResiduo'

type Filtro = Exclude<FiltroDeResiduos, 'todos'>

const FILTROS: { valor: Filtro; texto: string }[] = [
  { valor: 'ativos', texto: 'Ativos' },
  { valor: 'inativos', texto: 'Inativos' },
  { valor: 'lixeira', texto: 'Lixeira' },
]

const VAZIO: Record<Filtro, { titulo: string; texto: string }> = {
  ativos: {
    titulo: 'Nenhum resíduo ativo',
    texto: 'Sem resíduos ativos, não há como montar leira. Cadastre um ou reative um inativo.',
  },
  inativos: {
    titulo: 'Nenhum resíduo inativo',
    texto: 'Desative um resíduo para tirá-lo da montagem de leira sem perder o cadastro.',
  },
  lixeira: {
    titulo: 'Lixeira vazia',
    texto: 'Resíduos movidos para a lixeira ficam aqui até serem restaurados ou excluídos de vez.',
  },
}

export function GestaoDeResiduos() {
  const [filtro, definirFiltro] = useState<Filtro>('ativos')
  const [cadastrando, definirCadastrando] = useState(false)
  const consulta = usarResiduos(filtro)
  const criar = usarCriarResiduo()

  return (
    <div className="pilha">
      <div className="linha linha--entre linha--envolver">
        <div className="filtros" role="group" aria-label="Filtrar resíduos por situação" style={{ margin: 0 }}>
          {FILTROS.map((opcao) => (
            <button
              key={opcao.valor}
              type="button"
              className="filtro"
              aria-pressed={filtro === opcao.valor}
              onClick={() => definirFiltro(opcao.valor)}
            >
              {opcao.texto}
            </button>
          ))}
        </div>
        {!cadastrando ? (
          <Botao
            onClick={() => {
              criar.reset()
              definirCadastrando(true)
            }}
          >
            Novo resíduo
          </Botao>
        ) : null}
      </div>

      {cadastrando ? (
        <Cartao>
          <h2 className="secao-titulo" style={{ marginBottom: 'var(--esp-4)' }}>
            Novo resíduo
          </h2>
          <FormularioDeResiduo
            enviando={criar.isPending}
            erro={criar.error}
            aoCancelar={() => definirCadastrando(false)}
            aoEnviar={(dados) =>
              criar.mutate(dados, {
                onSuccess: () => {
                  definirCadastrando(false)
                  definirFiltro('ativos')
                },
              })
            }
          />
        </Cartao>
      ) : null}

      {filtro === 'lixeira' && (consulta.data?.length ?? 0) > 0 ? (
        <p className="texto-secundario">
          Restaurar devolve o resíduo à situação de antes (ativo ou inativo). Excluir de vez não tem
          volta; as leiras montadas com ele continuam com a cópia dos valores.
        </p>
      ) : null}

      {consulta.isPending ? <ListaEsqueleto itens={4} altura={96} /> : null}
      {consulta.isError ? (
        <FaixaDeErro
          titulo="Não foi possível carregar os resíduos"
          acoes={[{ texto: 'Tentar de novo', ao: () => void consulta.refetch() }]}
        >
          {descreverErro(consulta.error)}
        </FaixaDeErro>
      ) : null}
      {consulta.data && consulta.data.length === 0 ? (
        <EstadoVazio icone="leira" titulo={VAZIO[filtro].titulo}>
          {VAZIO[filtro].texto}
        </EstadoVazio>
      ) : null}

      <ul className="lista-gestao">
        {(consulta.data ?? []).map((residuo) => (
          <li key={residuo.id}>
            <ItemDeResiduo residuo={residuo} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function ItemDeResiduo({ residuo }: { residuo: Residuo }) {
  const [editando, definirEditando] = useState(false)
  const [confirmandoExclusao, definirConfirmandoExclusao] = useState(false)
  const atualizar = usarAtualizarResiduo()
  const transicionar = usarTransicionarResiduo()
  const excluir = usarExcluirResiduo()

  const erro = transicionar.error ?? excluir.error
  const ocupado = transicionar.isPending || excluir.isPending

  if (editando) {
    return (
      <Cartao>
        <h2 className="secao-titulo" style={{ marginBottom: 'var(--esp-4)' }}>
          Editar {residuo.nome}
        </h2>
        <FormularioDeResiduo
          residuo={residuo}
          enviando={atualizar.isPending}
          erro={atualizar.error}
          aoCancelar={() => definirEditando(false)}
          aoEnviar={(dados) =>
            atualizar.mutate({ id: residuo.id, dados }, { onSuccess: () => definirEditando(false) })
          }
        />
      </Cartao>
    )
  }

  const relacaoCn = Number(residuo.percentual_carbono) / Number(residuo.percentual_nitrogenio)

  return (
    <Cartao compacto className={residuo.situacao !== 'ativo' ? 'cartao--apagado' : undefined}>
      <div className="item-gestao">
        <div className="item-gestao__dados">
          <div className="linha linha--envolver">
            <strong className="item-gestao__nome">{residuo.nome}</strong>
            {residuo.situacao === 'inativo' ? <Selo>Inativo</Selo> : null}
            {residuo.situacao === 'lixeira' && residuo.excluido_em ? (
              <Selo tom="atencao">Na lixeira desde {formatarData(residuo.excluido_em)}</Selo>
            ) : null}
          </div>
          <p className="texto-secundario">{ROTULO_CATEGORIA_RESIDUO[residuo.categoria]}</p>
          <p className="item-gestao__valores mono">
            C {formatarNumero(residuo.percentual_carbono, 1)}% · N{' '}
            {formatarNumero(residuo.percentual_nitrogenio, 2)}% · umidade{' '}
            {formatarNumero(residuo.teor_umidade_percentual, 0)}%
            {Number.isFinite(relacaoCn) ? ` · C/N ${formatarNumero(relacaoCn, 1)}` : ''}
          </p>
        </div>

        {confirmandoExclusao ? (
          <div className="confirmacao-perigo" role="alertdialog" aria-label="Confirmar exclusão">
            <p>
              Excluir <strong>{residuo.nome}</strong> de vez? Esta ação não tem volta.
            </p>
            <div className="linha linha--envolver">
              <Botao
                variante="perigo"
                carregando={excluir.isPending}
                textoCarregando="Excluindo…"
                onClick={() => excluir.mutate(residuo.id)}
              >
                Excluir definitivamente
              </Botao>
              <Botao variante="texto" onClick={() => definirConfirmandoExclusao(false)}>
                Cancelar
              </Botao>
            </div>
          </div>
        ) : (
          <div className="item-gestao__acoes">
            {residuo.situacao === 'lixeira' ? (
              <>
                <Botao
                  variante="secundario"
                  disabled={ocupado}
                  onClick={() => transicionar.mutate({ id: residuo.id, acao: 'restaurar' })}
                >
                  Restaurar
                </Botao>
                <Botao variante="texto" className="botao--texto-perigo" disabled={ocupado} onClick={() => definirConfirmandoExclusao(true)}>
                  Excluir de vez
                </Botao>
              </>
            ) : (
              <>
                <Botao variante="secundario" disabled={ocupado} onClick={() => definirEditando(true)}>
                  Editar
                </Botao>
                <Botao
                  variante="secundario"
                  disabled={ocupado}
                  onClick={() =>
                    transicionar.mutate({
                      id: residuo.id,
                      acao: residuo.situacao === 'ativo' ? 'desativar' : 'reativar',
                    })
                  }
                >
                  {residuo.situacao === 'ativo' ? 'Desativar' : 'Reativar'}
                </Botao>
                <Botao
                  variante="texto"
                  disabled={ocupado}
                  onClick={() => transicionar.mutate({ id: residuo.id, acao: 'lixeira' })}
                >
                  Mover para a lixeira
                </Botao>
              </>
            )}
          </div>
        )}
      </div>

      {erro ? (
        <FaixaDeErro titulo="Não foi possível concluir">{descreverErro(erro)}</FaixaDeErro>
      ) : null}
    </Cartao>
  )
}
