/** Lista das leiras da usina — tela inicial do operador. */

import { Link, useNavigate } from 'react-router-dom'

import type { Afericao, Leira } from '@/aplicacao/contratos/tipos'
import { usarAfericoes } from '@/aplicacao/hooks/usar-afericoes'
import { usarLeiras } from '@/aplicacao/hooks/usar-leiras'
import { resumirCiclo, type ResumoDoCiclo } from '@/dominio/ciclo'
import { JANELA_RETROATIVA_HORAS } from '@/dominio/faixas'
import { diasDesde, formatarMassa, formatarNumero } from '@/dominio/formatacao'
import { ROTULO_STATUS_LEIRA } from '@/dominio/rotulos'
import { classificarTemperatura, formatarTemperatura } from '@/dominio/temperatura'
import { descreverErro } from '@/infraestrutura/http/erros'
import { AvisoDeCarregamento, ListaEsqueleto } from '@/ui/componentes/Carregando'
import { Cartao } from '@/ui/componentes/Cartao'
import { EstadoVazio } from '@/ui/componentes/EstadoVazio'
import { FaixaDeErro } from '@/ui/componentes/FaixaDeErro'
import { Botao } from '@/ui/componentes/Botao'
import { Selo, type TomDoSelo } from '@/ui/componentes/Selo'
import { usarStatusDeRede } from '@/ui/hooks/usar-status-de-rede'
import { CAMINHOS } from '@/ui/rotas/caminhos'

const CLASSE_DA_LEITURA = {
  criogenica: '',
  mesofilica: 'leira-item__leitura--atencao',
  termofilica: 'leira-item__leitura--ok',
  excessiva: 'leira-item__leitura--perigo',
} as const

export function Leiras() {
  const navegar = useNavigate()
  const online = usarStatusDeRede()
  const { data: leiras, isPending, isError, error, refetch } = usarLeiras()
  // Uma consulta para todas as leiras: a última leitura de cada uma sai daqui.
  const { data: afericoes } = usarAfericoes()

  return (
    <section>
      <div className="pagina__cabecalho">
        <div>
          <h1>Leiras</h1>
          <p className="texto-secundario">Pátio em acompanhamento</p>
        </div>
        <Botao disabled={!online} onClick={() => navegar(CAMINHOS.novaLeira)}>
          Nova leira
        </Botao>
      </div>

      {isPending ? (
        <>
          <AvisoDeCarregamento texto="Carregando as leiras…" />
          <ListaEsqueleto itens={3} altura={168} />
        </>
      ) : null}

      {isError ? (
        <FaixaDeErro
          titulo="Não foi possível carregar as leiras"
          acoes={[{ texto: 'Tentar novamente', ao: () => void refetch() }]}
        >
          {descreverErro(error)}
        </FaixaDeErro>
      ) : null}

      {leiras && leiras.length === 0 ? (
        <EstadoVazio
          titulo="Nenhuma leira cadastrada"
          acao={
            <Link className="botao" to={CAMINHOS.novaLeira}>
              Cadastrar a primeira leira
            </Link>
          }
        >
          Cadastre a leira com a composição da mistura para o sistema calcular o
          traço e começar a acompanhar o ciclo.
        </EstadoVazio>
      ) : null}

      {leiras && leiras.length > 0 ? (
        <div className="lista-leiras">
          {leiras.map((leira) => (
            <ItemDeLeira
              key={leira.id}
              leira={leira}
              resumo={resumir(leira, afericoes)}
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

function resumir(leira: Leira, afericoes: Afericao[] | undefined): ResumoDoCiclo | null {
  if (!afericoes) return null
  return resumirCiclo(
    afericoes
      .filter((afericao) => afericao.leira_id === leira.id)
      .map((afericao) => ({
        temperatura: Number(afericao.temperatura_celsius),
        registradoEm: new Date(afericao.registrado_em),
      })),
    new Date(leira.data_montagem),
  )
}

/** Situação do ciclo em uma etiqueta: é o que o operador lê de relance. */
function seloDoCiclo(resumo: ResumoDoCiclo): { tom: TomDoSelo; texto: string } {
  if (resumo.termofilicaNoPrazo) return { tom: 'ok', texto: 'Conforme' }
  if (resumo.prazoTermofilicoVencido) return { tom: 'perigo', texto: 'Fora da regra' }
  return { tom: 'atencao', texto: 'Em aquecimento' }
}

function ItemDeLeira({ leira, resumo }: { leira: Leira; resumo: ResumoDoCiclo | null }) {
  const ultima = resumo?.ultimaLeitura ?? null
  const horasSemColeta = resumo?.horasSemColeta ?? null
  const recebeColeta = leira.status !== 'encerrada'
  // Coleta em atraso (ou nunca feita) é a única que ganha o botão em destaque:
  // com todos os botões azuis, nenhum chamava atenção.
  const coletaPendente =
    recebeColeta && (horasSemColeta === null || horasSemColeta > JANELA_RETROATIVA_HORAS)
  const selo = resumo ? seloDoCiclo(resumo) : null

  return (
    <Cartao compacto className="leira-item">
      <div className="leira-item__topo">
        {/* O código leva ao histórico da leira. */}
        <Link className="leira-item__codigo" to={CAMINHOS.leira(leira.id)}>
          {leira.codigo}
        </Link>
        {leira.status === 'ativa' && selo ? (
          <Selo tom={selo.tom}>{selo.texto}</Selo>
        ) : (
          <Selo tom="neutro">{ROTULO_STATUS_LEIRA[leira.status]}</Selo>
        )}
      </div>

      <div className="leira-item__leitura-bloco">
        {ultima ? (
          <>
            <p
              className={`leira-item__leitura ${
                CLASSE_DA_LEITURA[classificarTemperatura(ultima.temperatura)]
              }`}
            >
              {formatarTemperatura(ultima.temperatura)}
              <span className="leira-item__unidade">°C</span>
            </p>
            <p className="texto-secundario">
              última coleta há {formatarNumero(horasSemColeta ?? 0, 0)} h
            </p>
          </>
        ) : (
          <p className="texto-secundario">{resumo ? 'Sem coletas ainda' : 'Carregando leituras…'}</p>
        )}
      </div>

      <dl className="leira-item__dados">
        <div>
          <dt>Ciclo</dt>
          <dd>dia {diasDesde(leira.data_montagem)}</dd>
        </div>
        <div>
          <dt>C/N inicial</dt>
          <dd>{leira.relacao_cn_inicial ? formatarNumero(leira.relacao_cn_inicial, 1) : '—'}</dd>
        </div>
        <div>
          <dt>Lote</dt>
          <dd>{leira.massa_total_kg ? formatarMassa(leira.massa_total_kg) : '—'}</dd>
        </div>
      </dl>

      {/* Leira encerrada não recebe coleta: o ciclo já foi laudado. */}
      {recebeColeta ? (
        <Link
          className={`botao botao--bloco${coletaPendente ? '' : ' botao--secundario'}`}
          to={CAMINHOS.novaAfericao(leira.id)}
        >
          {coletaPendente ? 'Registrar aferição · em atraso' : 'Registrar aferição'}
        </Link>
      ) : null}
    </Cartao>
  )
}
