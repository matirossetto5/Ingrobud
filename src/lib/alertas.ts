import { mesAnterior, actualizaPorCac, type Presupuesto } from '@/types/presupuesto'
import type { Pago } from '@/types/pago'
import type { IndiceCac } from '@/types/indiceCac'
import { calcularResumenCobros, calcularResumenEtapas, saldoPendiente, ultimoMesCac } from '@/lib/cobros'
import { formatCurrency, formatMes } from '@/lib/utils'

/** Días desde que se envió un presupuesto para considerarlo "sin respuesta". */
export const DIAS_SIN_RESPUESTA = 7
/** Días sin registrar un cobro en un presupuesto aprobado con saldo para avisar. */
export const DIAS_SIN_COBRO = 30

export interface Alerta {
  id: string
  tipo: 'presupuesto' | 'cobro' | 'cac'
  titulo: string
  detalle: string
  to: string
}

const DIA_MS = 86_400_000

function diasEntre(desde: string, hasta: string): number {
  return Math.floor((Date.parse(hasta) - Date.parse(desde)) / DIA_MS)
}

function cuando(desde: string, hoy: string): string {
  const dias = Math.max(diasEntre(desde, hoy), 0)
  return dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : `hace ${dias} días`
}

export function calcularAlertas(
  presupuestos: Presupuesto[],
  pagos: Pago[],
  indices: IndiceCac[],
  hoy: string,
): Alerta[] {
  const alertas: Alerta[] = []

  for (const p of presupuestos) {
    if (p.estado !== 'enviado') continue
    const to = `/presupuestos/${p.id}`
    if (p.validoHasta && p.validoHasta < hoy) {
      alertas.push({
        id: `venc-${p.id}`,
        tipo: 'presupuesto',
        titulo: `${p.clienteNombre || 'Presupuesto'}: validez vencida`,
        detalle: `Venció hace ${diasEntre(p.validoHasta, hoy)} días y sigue sin respuesta. Reenviá o hacé una nueva revisión.`,
        to,
      })
    } else if (diasEntre(p.fecha, hoy) >= DIAS_SIN_RESPUESTA) {
      alertas.push({
        id: `resp-${p.id}`,
        tipo: 'presupuesto',
        titulo: `${p.clienteNombre || 'Presupuesto'}: sin respuesta`,
        detalle: `Enviado hace ${diasEntre(p.fecha, hoy)} días. Conviene hacer seguimiento.`,
        to,
      })
    }
  }

  const resumen = calcularResumenCobros(presupuestos, pagos)
  const conAvisoDeEtapa = new Set<string>()
  for (const r of resumen) {
    if (saldoPendiente(r) <= 0) continue
    for (const { etapa, pendiente } of calcularResumenEtapas(r.presupuesto, pagos).etapas) {
      if (!etapa.entregadaEl || pendiente <= 0.005) continue
      conAvisoDeEtapa.add(r.presupuesto.id)
      alertas.push({
        id: `entrega-${r.presupuesto.id}-${etapa.id}`,
        tipo: 'cobro',
        titulo: `${r.presupuesto.clienteNombre || 'Presupuesto'}: cobrar "${etapa.descripcion || 'etapa'}"`,
        detalle: `Entregada ${cuando(etapa.entregadaEl, hoy)} y quedan ${formatCurrency(pendiente, r.moneda)} (a valores base) sin cobrar.`,
        to: `/presupuestos/${r.presupuesto.id}`,
      })
    }
  }
  for (const r of resumen) {
    const saldo = saldoPendiente(r)
    if (saldo <= 0 || conAvisoDeEtapa.has(r.presupuesto.id)) continue
    const fechas = pagos.filter((pg) => pg.presupuestoId === r.presupuesto.id).map((pg) => pg.fecha)
    const ultimo = fechas.length > 0 ? fechas.reduce((a, b) => (a > b ? a : b)) : r.presupuesto.fecha
    const dias = diasEntre(ultimo, hoy)
    if (dias >= DIAS_SIN_COBRO) {
      alertas.push({
        id: `cobro-${r.presupuesto.id}`,
        tipo: 'cobro',
        titulo: `${r.presupuesto.clienteNombre || 'Presupuesto'}: saldo sin movimiento`,
        detalle: `Quedan ${formatCurrency(saldo, r.moneda)} (a valores base) y no hay cobros hace ${dias} días.`,
        to: `/presupuestos/${r.presupuesto.id}`,
      })
    }
  }

  // Los pesos se actualizan por CAC: si falta el índice del mes que ya debería estar publicado, los saldos quedan viejos.
  const usaCac = resumen.some((r) => saldoPendiente(r) > 0 && actualizaPorCac(r.presupuesto))
  if (usaCac) {
    const esperado = mesAnterior(hoy)
    const ultimo = ultimoMesCac(indices)
    if (ultimo < esperado) {
      alertas.push({
        id: 'cac',
        tipo: 'cac',
        titulo: `Falta cargar el índice CAC de ${formatMes(esperado)}`,
        detalle: ultimo
          ? `El último cargado es ${formatMes(ultimo)}. Hasta cargarlo, los saldos en pesos no reflejan la actualización.`
          : 'No hay ningún índice cargado: los saldos en pesos no se actualizan.',
        to: '/indices',
      })
    }
  }

  return alertas
}
