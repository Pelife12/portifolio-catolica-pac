import { describe, expect, it } from 'vitest'

import { cnpjValido, formatarCnpj, mascararCnpj } from './cnpj'

describe('CNPJ', () => {
  it('mascara conforme a digitação', () => {
    expect(mascararCnpj('11')).toBe('11')
    expect(mascararCnpj('11222')).toBe('11.222')
    expect(mascararCnpj('112223330001')).toBe('11.222.333/0001')
    expect(mascararCnpj('11222333000181999')).toBe('11.222.333/0001-81')
  })

  it('valida os dígitos verificadores como o backend', () => {
    expect(cnpjValido('11.222.333/0001-81')).toBe(true)
    expect(cnpjValido('11222333000181')).toBe(true)
    expect(cnpjValido('11.222.333/0001-80')).toBe(false)
    expect(cnpjValido('11.222.333/0001-91')).toBe(false)
    expect(cnpjValido('00.000.000/0000-00')).toBe(false)
    expect(cnpjValido('1122233300018')).toBe(false)
  })

  it('formata o CNPJ gravado só com dígitos', () => {
    expect(formatarCnpj('11222333000181')).toBe('11.222.333/0001-81')
    expect(formatarCnpj(null)).toBe('—')
  })
})
