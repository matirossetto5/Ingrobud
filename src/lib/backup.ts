import { collection, getDocs, type DocumentData } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { getClientes } from '@/lib/clientes'
import { getPagos } from '@/lib/pagos'
import { getPresupuestos } from '@/lib/presupuestos'
import { calcularResumenCobros, etapaDePago } from '@/lib/cobros'
import { codigoPresupuesto, calcularTotalPresupuesto } from '@/types/presupuesto'
import { formatNumeroRecibo } from '@/lib/reciboPdf'

function descargar(contenido: BlobPart, nombre: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const hoy = () => new Date().toISOString().slice(0, 10)

/** Pasa Timestamps de Firestore a texto ISO para poder serializar. */
function plano(valor: unknown): unknown {
  if (valor && typeof valor === 'object') {
    if ('toDate' in valor && typeof (valor as { toDate: unknown }).toDate === 'function') {
      return (valor as { toDate: () => Date }).toDate().toISOString()
    }
    if (Array.isArray(valor)) return valor.map(plano)
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, plano(v)]))
  }
  return valor
}

async function leerColeccion(...ruta: [string, ...string[]]): Promise<(DocumentData & { id: string })[]> {
  if (!db) throw new Error('Firebase no está configurado.')
  const snap = await getDocs(collection(db, ...ruta))
  return snap.docs.map((d) => ({ id: d.id, ...(plano(d.data()) as DocumentData) }))
}

/** Copia completa de los datos (con revisiones, índices, configuración y contadores) en un JSON. */
export async function descargarCopiaCompleta(): Promise<void> {
  const [clientes, presupuestos, pagos, indicesCac, config, counters] = await Promise.all([
    leerColeccion('clientes'),
    leerColeccion('presupuestos'),
    leerColeccion('pagos'),
    leerColeccion('indicesCac'),
    leerColeccion('config'),
    leerColeccion('counters'),
  ])
  const presupuestosConRevisiones = await Promise.all(
    presupuestos.map(async (p) => ({ ...p, revisiones: await leerColeccion('presupuestos', p.id, 'revisiones') })),
  )
  const copia = { generadaEl: new Date().toISOString(), clientes, presupuestos: presupuestosConRevisiones, pagos, indicesCac, config, counters }
  descargar(JSON.stringify(copia, null, 2), `ingroma-copia-${hoy()}.json`, 'application/json')
}

type Celda = string | number | null | undefined

/** CSV para Excel en español: separador `;`, decimales con coma y UTF-8 con BOM (para los acentos). */
export function csv(encabezados: string[], filas: Celda[][]): string {
  const celda = (c: Celda) => {
    if (c === null || c === undefined) return ''
    if (typeof c === 'number') return String(Math.round(c * 10000) / 10000).replace('.', ',')
    return /[";\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c
  }
  return '﻿' + [encabezados, ...filas].map((f) => f.map(celda).join(';')).join('\r\n')
}

export async function exportarClientesCsv(): Promise<void> {
  const clientes = await getClientes()
  descargar(
    csv(
      ['Nombre', 'Empresa', 'Email', 'Teléfono', 'Dirección', 'Notas'],
      clientes.map((c) => [c.nombre, c.empresa, c.email, c.telefono, c.direccion, c.notas]),
    ),
    `clientes-${hoy()}.csv`,
    'text/csv;charset=utf-8',
  )
}

export async function exportarPresupuestosCsv(): Promise<void> {
  const [presupuestos, pagos] = await Promise.all([getPresupuestos(), getPagos()])
  const resumen = new Map(calcularResumenCobros(presupuestos, pagos).map((r) => [r.presupuesto.id, r]))
  descargar(
    csv(
      ['Código', 'Revisión', 'Cliente', 'Proyecto', 'Estado', 'Fecha', 'Válido hasta', 'Moneda', 'Mes base CAC', 'Total', 'Cobrado (nominal)', 'Cancelado (valores base)', 'Saldo (valores base)'],
      presupuestos.map((p) => {
        const r = resumen.get(p.id)
        return [
          codigoPresupuesto(p.numero),
          p.revision,
          p.clienteNombre,
          p.proyecto,
          p.estado,
          p.fecha,
          p.validoHasta,
          p.moneda,
          p.mesBaseCac,
          calcularTotalPresupuesto(p.secciones),
          r?.cobradoNominal ?? 0,
          r?.cobrado ?? 0,
          r?.saldo ?? 0,
        ]
      }),
    ),
    `presupuestos-${hoy()}.csv`,
    'text/csv;charset=utf-8',
  )
}

export async function exportarPagosCsv(): Promise<void> {
  const [presupuestos, pagos] = await Promise.all([getPresupuestos(), getPagos()])
  const porId = new Map(presupuestos.map((p) => [p.id, p]))
  descargar(
    csv(
      ['Fecha', 'Recibo', 'Presupuesto', 'Cliente', 'Etapa', 'Monto cobrado', 'Moneda', 'Monto a valores base', 'Mes índice CAC', 'Coeficiente', 'Método', 'Notas'],
      pagos.map((pg) => {
        const p = porId.get(pg.presupuestoId)
        return [
          pg.fecha,
          pg.numeroRecibo ? formatNumeroRecibo(pg.numeroRecibo) : '',
          p ? codigoPresupuesto(p.numero) : '',
          pg.clienteNombre,
          p ? etapaDePago(pg, p) : '',
          pg.monto,
          pg.moneda,
          pg.montoBase,
          pg.mesIndice,
          pg.coeficiente,
          pg.metodo,
          pg.notas,
        ]
      }),
    ),
    `pagos-${hoy()}.csv`,
    'text/csv;charset=utf-8',
  )
}
