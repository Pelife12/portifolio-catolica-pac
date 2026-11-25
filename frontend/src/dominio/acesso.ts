/** Regras de acesso que a tela precisa conhecer (a API aplica as mesmas). */

import type { PapelUsuario } from './enums'

/** Mesmo mínimo do backend (dto/usuario.py). */
export const TAMANHO_MINIMO_DA_SENHA = 8

const PAPEIS_DE_GESTAO: readonly PapelUsuario[] = ['gestor', 'administrador']

/** Gestão: usina, usuários, catálogo de resíduos e o laudo em PDF. */
export function ehGestao(papel: PapelUsuario | undefined): boolean {
  return papel !== undefined && PAPEIS_DE_GESTAO.includes(papel)
}

/** Papéis que quem está logado pode atribuir: só administrador cria administrador. */
export function papeisAtribuiveis(papelDeQuemAtribui: PapelUsuario): PapelUsuario[] {
  return papelDeQuemAtribui === 'administrador'
    ? ['operador', 'gestor', 'administrador']
    : ['operador', 'gestor']
}

/**
 * Senha provisória para entregar ao usuário (ou ditar no pátio): sem
 * caracteres que se confundem (0/O, 1/l/I), em blocos de 4 para ler em voz alta.
 */
export function gerarSenhaProvisoria(aleatorio: (n: number) => Uint8Array = bytesAleatorios): string {
  const alfabeto = 'abcdefghjkmnpqrstuvwxyz23456789'
  const bytes = aleatorio(12)
  const letras = Array.from(bytes, (b) => alfabeto[b % alfabeto.length]).join('')
  return `${letras.slice(0, 4)}-${letras.slice(4, 8)}-${letras.slice(8, 12)}`
}

function bytesAleatorios(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n))
}

export type EtapaPendente = 'troca_de_senha' | 'usina' | 'sem_usina'

/**
 * O que falta para o usuário usar o sistema, na ordem em que é resolvido:
 * primeiro a senha provisória, depois a usina. Só a gestão cadastra a usina;
 * operador sem usina depende dela (`sem_usina`).
 */
export function etapaPendente(usuario: {
  troca_de_senha_obrigatoria: boolean
  usina_id: string | null
  papel: PapelUsuario
}): EtapaPendente | null {
  if (usuario.troca_de_senha_obrigatoria) return 'troca_de_senha'
  if (usuario.usina_id === null) return ehGestao(usuario.papel) ? 'usina' : 'sem_usina'
  return null
}
