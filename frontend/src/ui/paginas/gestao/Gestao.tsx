/** Área da gestão: catálogo de resíduos, usuários e dados da usina. */

import { NavLink, Outlet } from 'react-router-dom'

import { CAMINHOS } from '@/ui/rotas/caminhos'

const SECOES = [
  { para: CAMINHOS.gestaoResiduos, texto: 'Resíduos' },
  { para: CAMINHOS.gestaoUsuarios, texto: 'Usuários' },
  { para: CAMINHOS.gestaoUsina, texto: 'Usina' },
]

export function Gestao() {
  return (
    <section>
      <div className="pagina__cabecalho">
        <div>
          <h1>Gestão</h1>
          <p className="texto-secundario">Configuração da usina. Toda alteração fica na auditoria.</p>
        </div>
      </div>

      <nav className="secoes" aria-label="Seções da gestão">
        {SECOES.map((secao) => (
          <NavLink key={secao.para} to={secao.para} className="secoes__item">
            {secao.texto}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </section>
  )
}
