/** Mapa de rotas da aplicação. */

import { Navigate, Route, Routes } from 'react-router-dom'

import { CascaDoApp } from '@/ui/layout/CascaDoApp'
import { AfericaoRegistrada } from '@/ui/paginas/AfericaoRegistrada'
import { Alertas } from '@/ui/paginas/Alertas'
import { Conta } from '@/ui/paginas/Conta'
import { FilaDeEnvio } from '@/ui/paginas/FilaDeEnvio'
import { Gestao } from '@/ui/paginas/gestao/Gestao'
import { GestaoDeResiduos } from '@/ui/paginas/gestao/GestaoDeResiduos'
import { GestaoDeUsuarios } from '@/ui/paginas/gestao/GestaoDeUsuarios'
import { GestaoDaUsina } from '@/ui/paginas/gestao/GestaoDaUsina'
import { HistoricoDaLeira } from '@/ui/paginas/HistoricoDaLeira'
import { Leiras } from '@/ui/paginas/Leiras'
import { Login } from '@/ui/paginas/Login'
import { NaoEncontrada } from '@/ui/paginas/NaoEncontrada'
import { NovaAfericao } from '@/ui/paginas/NovaAfericao'
import { NovaLeira } from '@/ui/paginas/NovaLeira'
import { Painel } from '@/ui/paginas/Painel'
import { CadastroDaUsina } from '@/ui/paginas/primeiro-acesso/CadastroDaUsina'
import { TrocaDeSenhaProvisoria } from '@/ui/paginas/primeiro-acesso/TrocaDeSenhaProvisoria'

import { CAMINHOS } from './caminhos'
import { RotaComRede } from './RotaComRede'
import { RotaDeGestao } from './RotaDeGestao'
import { RotaLiberada } from './RotaLiberada'
import { RotaProtegida } from './RotaProtegida'

export function Rotas() {
  return (
    <Routes>
      <Route path={CAMINHOS.login} element={<Login />} />
      {/* A lista de leiras é a casa do operador. */}
      <Route path="/" element={<Navigate to={CAMINHOS.leiras} replace />} />

      <Route element={<RotaProtegida />}>
        {/* Primeiro acesso: autenticado, mas ainda sem liberação para o pátio. */}
        <Route path={CAMINHOS.primeiroAcessoSenha} element={<TrocaDeSenhaProvisoria />} />
        <Route path={CAMINHOS.primeiroAcessoUsina} element={<CadastroDaUsina />} />

        <Route element={<RotaLiberada />}>
          <Route element={<CascaDoApp />}>
            <Route path={CAMINHOS.leiras} element={<Leiras />} />
            <Route path={CAMINHOS.novaAfericao()} element={<NovaAfericao />} />
            <Route path={CAMINHOS.afericaoRegistrada()} element={<AfericaoRegistrada />} />
            <Route path={CAMINHOS.fila} element={<FilaDeEnvio />} />

            {/* Daqui para baixo, só com internet. */}
            <Route element={<RotaComRede />}>
              {/* Rota estática antes da dinâmica: /leiras/nova não é um id. */}
              <Route path={CAMINHOS.novaLeira} element={<NovaLeira />} />
              <Route path={CAMINHOS.leira()} element={<HistoricoDaLeira />} />
              <Route path={CAMINHOS.painel} element={<Painel />} />
              <Route path={CAMINHOS.alertas} element={<Alertas />} />
              <Route path={CAMINHOS.conta} element={<Conta />} />

              <Route element={<RotaDeGestao />}>
                <Route path={CAMINHOS.gestao} element={<Gestao />}>
                  <Route index element={<Navigate to={CAMINHOS.gestaoResiduos} replace />} />
                  <Route path={CAMINHOS.gestaoResiduos} element={<GestaoDeResiduos />} />
                  <Route path={CAMINHOS.gestaoUsuarios} element={<GestaoDeUsuarios />} />
                  <Route path={CAMINHOS.gestaoUsina} element={<GestaoDaUsina />} />
                </Route>
              </Route>
            </Route>

            {/* Sem sessão, a RotaProtegida leva ao login antes de chegar aqui. */}
            <Route path="*" element={<NaoEncontrada />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  )
}
