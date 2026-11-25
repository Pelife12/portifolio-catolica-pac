/**
 * CNPJ: máscara de digitação e a mesma validação do backend
 * (`domain/services/cnpj.py`), para o erro aparecer no campo, antes do envio.
 * A API continua sendo a palavra final.
 */

export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, '')
}

/** Aplica 00.000.000/0000-00 conforme a digitação, sem passar de 14 dígitos. */
export function mascararCnpj(valor: string): string {
  const d = somenteDigitos(valor).slice(0, 14)
  return [
    d.slice(0, 2),
    d.length > 2 ? `.${d.slice(2, 5)}` : '',
    d.length > 5 ? `.${d.slice(5, 8)}` : '',
    d.length > 8 ? `/${d.slice(8, 12)}` : '',
    d.length > 12 ? `-${d.slice(12, 14)}` : '',
  ].join('')
}

function digitoVerificador(base: string): number {
  const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const soma = [...base].reduce((total, digito, i) => total + Number(digito) * (pesos[i] ?? 0), 0)
  const resto = soma % 11
  return resto < 2 ? 0 : 11 - resto
}

export function cnpjValido(valor: string): boolean {
  const d = somenteDigitos(valor)
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false
  const primeiro = digitoVerificador(d.slice(0, 12))
  const segundo = digitoVerificador(d.slice(0, 12) + primeiro)
  return d.endsWith(`${primeiro}${segundo}`)
}

/** Exibição de um CNPJ gravado (só dígitos) no formato de documento. */
export function formatarCnpj(valor: string | null): string {
  return valor ? mascararCnpj(valor) : '—'
}
