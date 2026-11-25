/**
 * Primeiro acesso, etapa 2: o gestor inicial cadastra a usina (uma por
 * instalação) e escolhe com quais resíduos do catálogo padrão começar.
 * Nada disso vem pré-cadastrado: a usina é dele, e os resíduos também.
 */

import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'

import type { ResiduoPadrao } from '@/aplicacao/contratos/tipos'
import { usarConfigurarUsina, usarResiduosPadrao } from '@/aplicacao/hooks/usar-gestao'
import { usarUsuarioAtual } from '@/aplicacao/hooks/usar-sessao'
import { ehGestao } from '@/dominio/acesso'
import { formatarNumero } from '@/dominio/formatacao'
import { ROTULO_CATEGORIA_RESIDUO } from '@/dominio/rotulos'
import { descreverErro } from '@/infraestrutura/http/erros'
import { Botao } from '@/ui/componentes/Botao'
import {
  CamposDaUsina,
  usinaEmBranco,
  usinaParaEnvio,
  validarUsina,
} from '@/ui/componentes/CamposDaUsina'
import { Cartao } from '@/ui/componentes/Cartao'
import { ListaEsqueleto } from '@/ui/componentes/Carregando'
import { FaixaDeErro } from '@/ui/componentes/FaixaDeErro'
import { CAMINHOS } from '@/ui/rotas/caminhos'

import { AguardandoGestao } from './AguardandoGestao'
import { CascaDoPrimeiroAcesso } from './CascaDoPrimeiroAcesso'

export function CadastroDaUsina() {
  const { data: usuario } = usarUsuarioAtual()
  const catalogo = usarResiduosPadrao()
  const configurar = usarConfigurarUsina()

  const [valores, definirValores] = useState(usinaEmBranco)
  const [tentouEnviar, definirTentouEnviar] = useState(false)
  const [escolhidos, definirEscolhidos] = useState<Set<string>>(new Set())

  // O catálogo chega marcado por inteiro: desmarcar é mais rápido que caçar.
  useEffect(() => {
    if (catalogo.data) definirEscolhidos(new Set(catalogo.data.map((r) => r.nome)))
  }, [catalogo.data])

  const erros = useMemo(() => (tentouEnviar ? validarUsina(valores) : {}), [tentouEnviar, valores])

  if (usuario?.troca_de_senha_obrigatoria) {
    return <Navigate to={CAMINHOS.primeiroAcessoSenha} replace />
  }
  if (usuario && usuario.usina_id !== null) return <Navigate to={CAMINHOS.leiras} replace />
  if (usuario && !ehGestao(usuario.papel)) return <AguardandoGestao />

  function alternar(nome: string) {
    definirEscolhidos((atuais) => {
      const novos = new Set(atuais)
      if (novos.has(nome)) novos.delete(nome)
      else novos.add(nome)
      return novos
    })
  }

  function enviar() {
    definirTentouEnviar(true)
    if (Object.keys(validarUsina(valores)).length > 0) return
    configurar.mutate({ ...usinaParaEnvio(valores), residuos_padrao: [...escolhidos] })
    // Com sucesso, o usuário recarregado já tem usina e o Navigate acima leva às leiras.
  }

  const grupos = agrupar(catalogo.data ?? [])
  const total = catalogo.data?.length ?? 0

  return (
    <CascaDoPrimeiroAcesso
      larga
      passo={{ atual: 2, total: 2 }}
      titulo="Cadastre a usina"
      descricao="Estes dados identificam a usina nos laudos. Só podem ser preenchidos uma vez nesta instalação; depois, edite em Gestão › Usina."
    >
      <form
        className="pilha"
        noValidate
        onSubmit={(evento) => {
          evento.preventDefault()
          enviar()
        }}
      >
        <Cartao>
          <h2 className="secao-titulo" style={{ marginBottom: 'var(--esp-4)' }}>
            Dados da usina
          </h2>
          <CamposDaUsina valores={valores} aoMudar={definirValores} erros={erros} />
        </Cartao>

        <Cartao>
          <div className="linha linha--entre" style={{ marginBottom: 'var(--esp-2)' }}>
            <h2 className="secao-titulo">Resíduos para começar</h2>
            {total > 0 ? (
              <span className="texto-secundario">
                {escolhidos.size} de {total}
              </span>
            ) : null}
          </div>
          <p className="texto-secundario" style={{ marginBottom: 'var(--esp-4)' }}>
            Valores de referência da literatura. Depois você ajusta os teores, desativa os que
            não usa e cadastra outros em Gestão › Resíduos.
          </p>

          {catalogo.isPending ? <ListaEsqueleto itens={4} altura={56} /> : null}
          {catalogo.isError ? (
            <FaixaDeErro
              titulo="Não foi possível carregar o catálogo"
              acoes={[{ texto: 'Tentar de novo', ao: () => void catalogo.refetch() }]}
            >
              {descreverErro(catalogo.error)}
            </FaixaDeErro>
          ) : null}

          <div className="pilha">
            {grupos.map(([categoria, residuos]) => (
              <fieldset key={categoria} className="escolha-grupo">
                <legend className="rotulo">{ROTULO_CATEGORIA_RESIDUO[categoria]}</legend>
                {residuos.map((residuo) => (
                  <label key={residuo.nome} className="escolha">
                    <input
                      type="checkbox"
                      checked={escolhidos.has(residuo.nome)}
                      onChange={() => alternar(residuo.nome)}
                    />
                    <span className="escolha__texto">
                      <span className="escolha__nome">{residuo.nome}</span>
                      <span className="escolha__detalhe mono">
                        C {formatarNumero(residuo.percentual_carbono, 0)}% · N{' '}
                        {formatarNumero(residuo.percentual_nitrogenio, 1)}% · umidade{' '}
                        {formatarNumero(residuo.teor_umidade_percentual, 0)}%
                      </span>
                    </span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>

          {total > 0 && escolhidos.size === 0 ? (
            <p className="campo__auxiliar" style={{ marginTop: 'var(--esp-3)' }}>
              Sem resíduos, a montagem de leira fica vazia até você cadastrar os seus.
            </p>
          ) : null}
        </Cartao>

        {configurar.isError ? (
          <FaixaDeErro titulo="Não foi possível cadastrar a usina">
            {descreverErro(configurar.error)}
          </FaixaDeErro>
        ) : null}
        {tentouEnviar && Object.keys(erros).length > 0 ? (
          <p className="campo__auxiliar campo__auxiliar--erro" role="alert">
            Corrija os campos marcados em Dados da usina.
          </p>
        ) : null}

        <Botao
          type="submit"
          grande
          bloco
          carregando={configurar.isPending}
          textoCarregando="Cadastrando…"
        >
          Concluir e entrar no pátio
        </Botao>
      </form>
    </CascaDoPrimeiroAcesso>
  )
}

function agrupar(residuos: ResiduoPadrao[]): [ResiduoPadrao['categoria'], ResiduoPadrao[]][] {
  const ordem: ResiduoPadrao['categoria'][] = ['rico_em_carbono', 'rico_em_nitrogenio']
  return ordem
    .map((categoria) => [categoria, residuos.filter((r) => r.categoria === categoria)] as const)
    .filter(([, lista]) => lista.length > 0)
    .map(([categoria, lista]) => [categoria, lista])
}
