/**
 * Usuários da usina.
 *
 * Quem entra é cadastrado pela gestão com uma senha provisória, trocada pelo
 * próprio usuário no primeiro login. Ninguém é excluído: desativar corta o
 * acesso e mantém o nome nas aferições e nos laudos já registrados.
 */

import { useState } from 'react'

import type { PapelUsuario, Usuario } from '@/aplicacao/contratos/tipos'
import {
  usarAtualizarUsuario,
  usarCriarUsuario,
  usarRedefinirSenha,
  usarUsuarios,
} from '@/aplicacao/hooks/usar-gestao'
import { usarUsuarioAtual } from '@/aplicacao/hooks/usar-sessao'
import { gerarSenhaProvisoria, papeisAtribuiveis, TAMANHO_MINIMO_DA_SENHA } from '@/dominio/acesso'
import { ROTULO_PAPEL } from '@/dominio/rotulos'
import { descreverErro } from '@/infraestrutura/http/erros'
import { Botao } from '@/ui/componentes/Botao'
import { CampoDeTexto } from '@/ui/componentes/CampoDeTexto'
import { Cartao } from '@/ui/componentes/Cartao'
import { ListaEsqueleto } from '@/ui/componentes/Carregando'
import { FaixaDeErro } from '@/ui/componentes/FaixaDeErro'
import { Selo } from '@/ui/componentes/Selo'
import { Seletor } from '@/ui/componentes/Seletor'

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Credencial {
  nome: string
  email: string
  senha: string
}

export function GestaoDeUsuarios() {
  const { data: eu } = usarUsuarioAtual()
  const consulta = usarUsuarios()
  const [cadastrando, definirCadastrando] = useState(false)
  // Senha provisória recém-gerada: mostrada uma vez, para entregar ao usuário.
  const [entregar, definirEntregar] = useState<Credencial | null>(null)

  const usuarios = [...(consulta.data ?? [])].sort(
    (a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'),
  )

  return (
    <div className="pilha">
      <div className="linha linha--entre linha--envolver">
        <p className="texto-secundario">
          {usuarios.length > 0
            ? `${usuarios.filter((u) => u.ativo).length} com acesso · ${usuarios.filter((u) => !u.ativo).length} desativados`
            : ' '}
        </p>
        {!cadastrando && eu ? (
          <Botao
            onClick={() => {
              definirEntregar(null)
              definirCadastrando(true)
            }}
          >
            Novo usuário
          </Botao>
        ) : null}
      </div>

      {entregar ? <EntregaDeSenha credencial={entregar} aoFechar={() => definirEntregar(null)} /> : null}

      {cadastrando && eu ? (
        <NovoUsuario
          papelDeQuemCria={eu.papel}
          aoCancelar={() => definirCadastrando(false)}
          aoCriar={(credencial) => {
            definirCadastrando(false)
            definirEntregar(credencial)
          }}
        />
      ) : null}

      {consulta.isPending ? <ListaEsqueleto itens={3} altura={88} /> : null}
      {consulta.isError ? (
        <FaixaDeErro
          titulo="Não foi possível carregar os usuários"
          acoes={[{ texto: 'Tentar de novo', ao: () => void consulta.refetch() }]}
        >
          {descreverErro(consulta.error)}
        </FaixaDeErro>
      ) : null}

      <ul className="lista-gestao">
        {eu
          ? usuarios.map((usuario) => (
              <li key={usuario.id}>
                <ItemDeUsuario
                  usuario={usuario}
                  eu={eu}
                  aoRedefinir={(senha) =>
                    definirEntregar({ nome: usuario.nome, email: usuario.email, senha })
                  }
                />
              </li>
            ))
          : null}
      </ul>
    </div>
  )
}

function EntregaDeSenha({ credencial, aoFechar }: { credencial: Credencial; aoFechar: () => void }) {
  const [copiado, definirCopiado] = useState(false)
  const texto = `SERCO\nE-mail: ${credencial.email}\nSenha provisória: ${credencial.senha}`

  return (
    <Cartao tom="atencao" role="status">
      <div className="pilha">
        <h2 className="secao-titulo">Entregue o acesso a {credencial.nome}</h2>
        <dl className="ficha">
          <div>
            <dt>E-mail</dt>
            <dd>{credencial.email}</dd>
          </div>
          <div>
            <dt>Senha provisória</dt>
            <dd className="mono senha-provisoria">{credencial.senha}</dd>
          </div>
        </dl>
        <p className="texto-secundario">
          A senha aparece só agora. No primeiro login, a pessoa troca por uma senha dela.
        </p>
        <div className="linha linha--envolver">
          <Botao
            variante="secundario"
            onClick={() => {
              void navigator.clipboard?.writeText(texto).then(() => definirCopiado(true))
            }}
          >
            {copiado ? 'Copiado' : 'Copiar acesso'}
          </Botao>
          <Botao variante="texto" onClick={aoFechar}>
            Pronto, já entreguei
          </Botao>
        </div>
      </div>
    </Cartao>
  )
}

function NovoUsuario({
  papelDeQuemCria,
  aoCancelar,
  aoCriar,
}: {
  papelDeQuemCria: PapelUsuario
  aoCancelar: () => void
  aoCriar: (credencial: Credencial) => void
}) {
  const criar = usarCriarUsuario()
  const [nome, definirNome] = useState('')
  const [email, definirEmail] = useState('')
  const [papel, definirPapel] = useState<PapelUsuario>('operador')
  const [senha, definirSenha] = useState(() => gerarSenhaProvisoria())
  const [tentou, definirTentou] = useState(false)

  const erros = {
    nome: tentou && nome.trim() === '' ? 'Informe o nome.' : null,
    email: tentou && !EMAIL_VALIDO.test(email.trim()) ? 'Informe um e-mail válido.' : null,
    senha:
      senha.length < TAMANHO_MINIMO_DA_SENHA
        ? `Mínimo de ${TAMANHO_MINIMO_DA_SENHA} caracteres.`
        : null,
  }

  return (
    <Cartao>
      <h2 className="secao-titulo" style={{ marginBottom: 'var(--esp-4)' }}>
        Novo usuário
      </h2>
      <form
        className="pilha"
        noValidate
        onSubmit={(evento) => {
          evento.preventDefault()
          definirTentou(true)
          if (nome.trim() === '' || !EMAIL_VALIDO.test(email.trim()) || erros.senha) return
          const dados = { nome: nome.trim(), email: email.trim().toLowerCase(), papel, senha_provisoria: senha }
          criar.mutate(dados, {
            onSuccess: (usuario) => aoCriar({ nome: usuario.nome, email: usuario.email, senha }),
          })
        }}
      >
        <CampoDeTexto
          rotulo="Nome"
          maxLength={150}
          autoComplete="off"
          erro={erros.nome}
          value={nome}
          onChange={(evento) => definirNome(evento.target.value)}
        />
        <CampoDeTexto
          rotulo="E-mail"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          erro={erros.email}
          value={email}
          onChange={(evento) => definirEmail(evento.target.value)}
        />
        <SeletorDePapel papelDeQuemAtribui={papelDeQuemCria} value={papel} aoMudar={definirPapel} />
        <div className="campo-com-acao">
          <CampoDeTexto
            rotulo="Senha provisória"
            className="mono"
            autoComplete="off"
            spellCheck={false}
            erro={erros.senha}
            auxiliar="Gerada automaticamente. A pessoa troca no primeiro login."
            value={senha}
            onChange={(evento) => definirSenha(evento.target.value)}
          />
          <Botao variante="secundario" onClick={() => definirSenha(gerarSenhaProvisoria())}>
            Gerar outra
          </Botao>
        </div>

        {criar.isError ? (
          <FaixaDeErro titulo="Não foi possível cadastrar">{descreverErro(criar.error)}</FaixaDeErro>
        ) : null}

        <div className="linha linha--envolver">
          <Botao type="submit" carregando={criar.isPending} textoCarregando="Cadastrando…">
            Cadastrar usuário
          </Botao>
          <Botao variante="texto" onClick={aoCancelar}>
            Cancelar
          </Botao>
        </div>
      </form>
    </Cartao>
  )
}

function SeletorDePapel({
  papelDeQuemAtribui,
  value,
  aoMudar,
  disabled,
  auxiliar,
}: {
  papelDeQuemAtribui: PapelUsuario
  value: PapelUsuario
  aoMudar: (papel: PapelUsuario) => void
  disabled?: boolean
  auxiliar?: string
}) {
  const papeis = papeisAtribuiveis(papelDeQuemAtribui)
  // Um administrador editado por um gestor continua visível na lista.
  const opcoes = papeis.includes(value) ? papeis : [...papeis, value]
  return (
    <Seletor
      rotulo="Perfil"
      value={value}
      disabled={disabled}
      auxiliar={
        auxiliar ??
        'Operador: leiras, coletas e alertas. Gestor: tudo isso, mais laudo em PDF e esta gestão.'
      }
      opcoes={opcoes.map((p) => ({ valor: p, texto: ROTULO_PAPEL[p] }))}
      onChange={(evento) => aoMudar(evento.target.value as PapelUsuario)}
    />
  )
}

function ItemDeUsuario({
  usuario,
  eu,
  aoRedefinir,
}: {
  usuario: Usuario
  eu: Usuario
  aoRedefinir: (senha: string) => void
}) {
  const ehVoce = usuario.id === eu.id
  // Gestor não mexe em administrador; a API recusa do mesmo jeito.
  const podeMexer = eu.papel === 'administrador' || usuario.papel !== 'administrador'
  const [editando, definirEditando] = useState(false)
  const atualizar = usarAtualizarUsuario()
  const redefinir = usarRedefinirSenha()

  const erro = (editando ? null : atualizar.error) ?? redefinir.error
  const ocupado = atualizar.isPending || redefinir.isPending

  if (editando) {
    return (
      <EdicaoDeUsuario
        usuario={usuario}
        eu={eu}
        enviando={atualizar.isPending}
        erro={atualizar.error}
        aoCancelar={() => {
          atualizar.reset()
          definirEditando(false)
        }}
        aoSalvar={(dados) =>
          atualizar.mutate({ id: usuario.id, dados }, { onSuccess: () => definirEditando(false) })
        }
      />
    )
  }

  return (
    <Cartao compacto className={usuario.ativo ? undefined : 'cartao--apagado'}>
      <div className="item-gestao">
        <div className="item-gestao__dados">
          <div className="linha linha--envolver">
            <strong className="item-gestao__nome">{usuario.nome}</strong>
            {ehVoce ? <Selo tom="acento">Você</Selo> : null}
            <Selo>{ROTULO_PAPEL[usuario.papel]}</Selo>
            {!usuario.ativo ? <Selo tom="perigo">Desativado</Selo> : null}
            {usuario.ativo && usuario.troca_de_senha_obrigatoria ? (
              <Selo tom="atencao">Ainda não trocou a senha</Selo>
            ) : null}
          </div>
          <p className="texto-secundario">{usuario.email}</p>
        </div>

        {podeMexer ? (
          <div className="item-gestao__acoes">
            <Botao variante="secundario" disabled={ocupado} onClick={() => definirEditando(true)}>
              Editar
            </Botao>
            {!ehVoce ? (
              <>
                <Botao
                  variante="secundario"
                  disabled={ocupado}
                  onClick={() =>
                    atualizar.mutate({ id: usuario.id, dados: { ativo: !usuario.ativo } })
                  }
                >
                  {usuario.ativo ? 'Desativar' : 'Reativar'}
                </Botao>
                {usuario.ativo ? (
                  <Botao
                    variante="texto"
                    disabled={ocupado}
                    carregando={redefinir.isPending}
                    textoCarregando="Redefinindo…"
                    onClick={() => {
                      const senha = gerarSenhaProvisoria()
                      redefinir.mutate({ id: usuario.id, senha }, { onSuccess: () => aoRedefinir(senha) })
                    }}
                  >
                    Redefinir senha
                  </Botao>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      {erro ? <FaixaDeErro titulo="Não foi possível concluir">{descreverErro(erro)}</FaixaDeErro> : null}
    </Cartao>
  )
}

function EdicaoDeUsuario({
  usuario,
  eu,
  enviando,
  erro,
  aoCancelar,
  aoSalvar,
}: {
  usuario: Usuario
  eu: Usuario
  enviando: boolean
  erro: unknown
  aoCancelar: () => void
  aoSalvar: (dados: { nome: string; email: string; papel?: PapelUsuario }) => void
}) {
  const ehVoce = usuario.id === eu.id
  const [nome, definirNome] = useState(usuario.nome)
  const [email, definirEmail] = useState(usuario.email)
  const [papel, definirPapel] = useState<PapelUsuario>(usuario.papel)

  const valido = nome.trim() !== '' && EMAIL_VALIDO.test(email.trim())

  return (
    <Cartao>
      <h2 className="secao-titulo" style={{ marginBottom: 'var(--esp-4)' }}>
        Editar {usuario.nome}
      </h2>
      <form
        className="pilha"
        noValidate
        onSubmit={(evento) => {
          evento.preventDefault()
          if (!valido) return
          aoSalvar({
            nome: nome.trim(),
            email: email.trim().toLowerCase(),
            // O próprio perfil não é alterado por quem está logado (a API recusa).
            ...(ehVoce ? {} : { papel }),
          })
        }}
      >
        <CampoDeTexto
          rotulo="Nome"
          maxLength={150}
          erro={nome.trim() === '' ? 'Informe o nome.' : null}
          value={nome}
          onChange={(evento) => definirNome(evento.target.value)}
        />
        <CampoDeTexto
          rotulo="E-mail"
          type="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          erro={EMAIL_VALIDO.test(email.trim()) ? null : 'Informe um e-mail válido.'}
          value={email}
          onChange={(evento) => definirEmail(evento.target.value)}
        />
        <SeletorDePapel
          papelDeQuemAtribui={eu.papel}
          value={papel}
          aoMudar={definirPapel}
          disabled={ehVoce}
          auxiliar={ehVoce ? 'Seu próprio perfil só pode ser alterado por outro gestor.' : undefined}
        />

        {erro ? <FaixaDeErro titulo="Não foi possível salvar">{descreverErro(erro)}</FaixaDeErro> : null}

        <div className="linha linha--envolver">
          <Botao type="submit" disabled={!valido} carregando={enviando} textoCarregando="Salvando…">
            Salvar alterações
          </Botao>
          <Botao variante="texto" onClick={aoCancelar}>
            Cancelar
          </Botao>
        </div>
      </form>
    </Cartao>
  )
}
