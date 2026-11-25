/**
 * Campos de dados da usina, usados no primeiro acesso e na gestão.
 *
 * Os valores ficam como texto enquanto se edita (o CNPJ com máscara, as
 * coordenadas como digitadas) e só viram o contrato da API no envio.
 */

import { useState } from 'react'

import type { Usina, UsinaAtualizar } from '@/aplicacao/contratos/tipos'
import { usarDependencias } from '@/aplicacao/dependencias'
import { cnpjValido, mascararCnpj, somenteDigitos } from '@/dominio/cnpj'

import { Botao } from './Botao'
import { CampoDeTexto } from './CampoDeTexto'
import { Icone } from './Icone'

export interface UsinaEmEdicao {
  nome: string
  cnpj: string
  endereco: string
  latitude: string
  longitude: string
}

export function usinaEmBranco(): UsinaEmEdicao {
  return { nome: '', cnpj: '', endereco: '', latitude: '', longitude: '' }
}

export function usinaParaEdicao(usina: Usina): UsinaEmEdicao {
  return {
    nome: usina.nome,
    cnpj: usina.cnpj ? mascararCnpj(usina.cnpj) : '',
    endereco: usina.endereco ?? '',
    latitude: usina.latitude ?? '',
    longitude: usina.longitude ?? '',
  }
}

function numero(texto: string): number | null {
  if (texto.trim() === '') return null
  const valor = Number(texto.replace(',', '.'))
  return Number.isFinite(valor) ? valor : Number.NaN
}

export interface ErrosDaUsina {
  nome?: string
  cnpj?: string
  latitude?: string
  longitude?: string
}

export function validarUsina(valores: UsinaEmEdicao): ErrosDaUsina {
  const erros: ErrosDaUsina = {}
  if (valores.nome.trim() === '') erros.nome = 'Informe o nome da usina.'
  if (somenteDigitos(valores.cnpj) !== '' && !cnpjValido(valores.cnpj)) {
    erros.cnpj = 'CNPJ inválido. Confira os 14 dígitos.'
  }
  const lat = numero(valores.latitude)
  const lon = numero(valores.longitude)
  if (lat !== null && (Number.isNaN(lat) || lat < -90 || lat > 90)) {
    erros.latitude = 'Latitude entre -90 e 90.'
  }
  if (lon !== null && (Number.isNaN(lon) || lon < -180 || lon > 180)) {
    erros.longitude = 'Longitude entre -180 e 180.'
  }
  if ((lat === null) !== (lon === null)) {
    erros[lat === null ? 'latitude' : 'longitude'] = 'Informe latitude e longitude juntas.'
  }
  return erros
}

/** Campos vazios vão como nulo: na edição, apagar o CNPJ é removê-lo. */
export function usinaParaEnvio(valores: UsinaEmEdicao): Required<UsinaAtualizar> {
  return {
    nome: valores.nome.trim(),
    cnpj: somenteDigitos(valores.cnpj) || null,
    endereco: valores.endereco.trim() || null,
    latitude: numero(valores.latitude),
    longitude: numero(valores.longitude),
  }
}

interface Props {
  valores: UsinaEmEdicao
  aoMudar: (valores: UsinaEmEdicao) => void
  /** Erros só aparecem depois da primeira tentativa de envio. */
  erros: ErrosDaUsina
}

export function CamposDaUsina({ valores, aoMudar, erros }: Props) {
  const { localizador } = usarDependencias()
  const [capturando, definirCapturando] = useState(false)
  const [falhaDoGps, definirFalhaDoGps] = useState<string | null>(null)

  const mudar = (campo: keyof UsinaEmEdicao, valor: string) => aoMudar({ ...valores, [campo]: valor })

  async function usarLocalizacaoAtual() {
    definirCapturando(true)
    definirFalhaDoGps(null)
    try {
      const { latitude, longitude } = await localizador.capturar()
      aoMudar({ ...valores, latitude: latitude.toFixed(6), longitude: longitude.toFixed(6) })
    } catch (erro) {
      definirFalhaDoGps(
        erro instanceof Error ? erro.message : 'Não foi possível obter a localização.',
      )
    } finally {
      definirCapturando(false)
    }
  }

  return (
    <div className="pilha">
      <CampoDeTexto
        rotulo="Nome da usina"
        required
        maxLength={150}
        autoComplete="organization"
        erro={erros.nome}
        value={valores.nome}
        onChange={(evento) => mudar('nome', evento.target.value)}
      />
      <CampoDeTexto
        rotulo="CNPJ"
        inputMode="numeric"
        placeholder="00.000.000/0000-00"
        auxiliar="Opcional. Aparece no laudo da leira."
        erro={erros.cnpj}
        value={valores.cnpj}
        onChange={(evento) => mudar('cnpj', mascararCnpj(evento.target.value))}
      />
      <CampoDeTexto
        rotulo="Endereço"
        placeholder="Opcional"
        maxLength={255}
        autoComplete="street-address"
        value={valores.endereco}
        onChange={(evento) => mudar('endereco', evento.target.value)}
      />

      <fieldset className="campo-grupo">
        <legend className="rotulo">Localização do pátio</legend>
        <div className="campo-grupo__linha">
          <CampoDeTexto
            rotulo="Latitude"
            inputMode="decimal"
            placeholder="-26.486100"
            erro={erros.latitude}
            value={valores.latitude}
            onChange={(evento) => mudar('latitude', evento.target.value)}
          />
          <CampoDeTexto
            rotulo="Longitude"
            inputMode="decimal"
            placeholder="-49.066700"
            erro={erros.longitude}
            value={valores.longitude}
            onChange={(evento) => mudar('longitude', evento.target.value)}
          />
        </div>
        <Botao
          variante="secundario"
          carregando={capturando}
          textoCarregando="Obtendo localização…"
          onClick={() => void usarLocalizacaoAtual()}
        >
          <Icone nome="gps" tamanho={18} />
          Usar a localização deste aparelho
        </Botao>
        {falhaDoGps ? (
          <p className="campo__auxiliar campo__auxiliar--erro" role="alert">
            {falhaDoGps} Você pode digitar as coordenadas.
          </p>
        ) : (
          <p className="campo__auxiliar">Opcional. Faça isso de dentro do pátio, se puder.</p>
        )}
      </fieldset>
    </div>
  )
}
