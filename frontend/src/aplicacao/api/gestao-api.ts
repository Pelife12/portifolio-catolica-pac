/**
 * Primeiro acesso, dados da usina e usuários.
 *
 * Agrupados porque são a configuração da instalação: quem acessa, e qual usina.
 * A API recusa (403) quem não é da gestão; a tela só esconde o que não cabe.
 */

import type {
  ResiduoPadrao,
  Usina,
  UsinaAtualizar,
  UsinaInicial,
  Usuario,
  UsuarioAtualizar,
  UsuarioCriar,
} from '@/aplicacao/contratos/tipos'
import type { ClienteHttp } from '@/infraestrutura/http/cliente-http'

export class GestaoApi {
  constructor(private readonly http: ClienteHttp) {}

  // ------------------------------------------------------------ primeiro acesso
  residuosPadrao(): Promise<ResiduoPadrao[]> {
    return this.http.requisitar<ResiduoPadrao[]>('/primeiro-acesso/residuos-padrao')
  }

  configurarUsina(dados: UsinaInicial): Promise<Usina> {
    return this.http.requisitar<Usina>('/primeiro-acesso/usina', { metodo: 'POST', corpo: dados })
  }

  // ---------------------------------------------------------------------- usina
  obterUsina(): Promise<Usina> {
    return this.http.requisitar<Usina>('/usina')
  }

  atualizarUsina(dados: UsinaAtualizar): Promise<Usina> {
    return this.http.requisitar<Usina>('/usina', { metodo: 'PATCH', corpo: dados })
  }

  // ------------------------------------------------------------------- usuários
  listarUsuarios(): Promise<Usuario[]> {
    return this.http.requisitar<Usuario[]>('/usuarios', { parametros: { limite: 200 } })
  }

  criarUsuario(dados: UsuarioCriar): Promise<Usuario> {
    return this.http.requisitar<Usuario>('/usuarios', { metodo: 'POST', corpo: dados })
  }

  atualizarUsuario(usuarioId: string, dados: UsuarioAtualizar): Promise<Usuario> {
    return this.http.requisitar<Usuario>(`/usuarios/${usuarioId}`, {
      metodo: 'PATCH',
      corpo: dados,
    })
  }

  /** Grava uma senha provisória: o usuário é obrigado a trocá-la no próximo login. */
  redefinirSenha(usuarioId: string, senhaProvisoria: string): Promise<Usuario> {
    return this.http.requisitar<Usuario>(`/usuarios/${usuarioId}/redefinir-senha`, {
      metodo: 'POST',
      corpo: { senha_provisoria: senhaProvisoria },
    })
  }
}
