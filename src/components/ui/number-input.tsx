import * as React from 'react'
import { Input } from './input'

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'step' | 'min' | 'max'> & {
  value: number
  onValueChange: (value: number) => void
  /** Decimales que se muestran cuando el campo no está en edición (por defecto 2). */
  decimales?: number
}

const NUM_RE = /^[\d.,]*$/

/** Interpreta lo escrito en formato argentino ("1.234,5") o con punto decimal ("1234.5"). */
export function parseNumero(texto: string): number {
  let s = texto.trim().replace(/\s/g, '')
  if (!s) return 0
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else {
    const partes = s.split('.')
    // Varios puntos, o un punto seguido de exactamente 3 dígitos: son separadores de miles.
    if (partes.length > 2 || (partes.length === 2 && partes[1].length === 3)) s = partes.join('')
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : 0
}

function aTextoEdicion(n: number): string {
  return n ? String(n).replace('.', ',') : ''
}

/**
 * Campo numérico que no deja un 0 pegado al escribir, muestra separador de miles
 * cuando no se está editando y abre el teclado numérico en el celular.
 */
function NumberInput({ value, onValueChange, decimales = 2, onFocus, onBlur, ...props }: Props) {
  const [editando, setEditando] = React.useState(false)
  const [texto, setTexto] = React.useState(() => aTextoEdicion(value))

  // Si el valor cambia desde afuera mientras no se edita, sincronizar.
  React.useEffect(() => {
    if (!editando) setTexto(aTextoEdicion(value))
  }, [value, editando])

  const mostrado = editando
    ? texto
    : value
      ? value.toLocaleString('es-AR', { maximumFractionDigits: decimales })
      : ''

  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={mostrado}
      onFocus={(e) => {
        setEditando(true)
        setTexto(aTextoEdicion(value))
        const el = e.currentTarget
        requestAnimationFrame(() => el.select())
        onFocus?.(e)
      }}
      onBlur={(e) => {
        setEditando(false)
        onBlur?.(e)
      }}
      onChange={(e) => {
        const t = e.target.value
        if (!NUM_RE.test(t)) return
        setTexto(t)
        onValueChange(parseNumero(t))
      }}
    />
  )
}

export { NumberInput }
