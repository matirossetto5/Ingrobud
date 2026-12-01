import { actualizaPorCac, type PresupuestoVersion } from '@/types/presupuesto'
import { formatMes } from '@/lib/utils'

/** Cláusula de moneda y actualización que se muestra en el detalle y en el PDF. */
export function textoActualizacion(presupuesto: Pick<PresupuestoVersion, 'moneda' | 'mesBaseCac'>): string {
  if (presupuesto.moneda === 'USD') {
    return 'Montos expresados en dólares estadounidenses. No están sujetos a actualización.'
  }
  if (actualizaPorCac(presupuesto)) {
    return (
      'El presente presupuesto se encuentra sujeto a reajuste de precios de acuerdo con la variación del ' +
      'Índice del Costo de la Construcción (CAC) publicado por la Cámara Argentina de la Construcción. ' +
      'La actualización se calculará utilizando como base el índice correspondiente al mes de ' +
      `${formatMes(presupuesto.mesBaseCac).toUpperCase()}, aplicándose la diferencia porcentual al momento de ` +
      'cada certificación o pago parcial. Los montos ya abonados no se actualizan.'
    )
  }
  return 'Montos expresados en pesos argentinos.'
}
