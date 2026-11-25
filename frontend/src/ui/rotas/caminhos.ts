/** Caminhos em um só lugar: nenhuma tela escreve URL literal. */

export const CAMINHOS = {
  login: '/entrar',
  primeiroAcessoSenha: '/primeiro-acesso/senha',
  primeiroAcessoUsina: '/primeiro-acesso/usina',
  leiras: '/leiras',
  novaLeira: '/leiras/nova',
  leira: (leiraId = ':leiraId') => `/leiras/${leiraId}`,
  novaAfericao: (leiraId = ':leiraId') => `/leiras/${leiraId}/afericao`,
  afericaoRegistrada: (leiraId = ':leiraId') => `/leiras/${leiraId}/afericao/registrada`,
  painel: '/painel',
  alertas: '/alertas',
  fila: '/fila',
  conta: '/conta',
  gestao: '/gestao',
  gestaoResiduos: '/gestao/residuos',
  gestaoUsuarios: '/gestao/usuarios',
  gestaoUsina: '/gestao/usina',
} as const
