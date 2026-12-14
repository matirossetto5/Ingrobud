export type EstadoPresupuesto = 'borrador' | 'enviado' | 'aprobado' | 'rechazado'

export const ESTADOS_PRESUPUESTO: { value: EstadoPresupuesto; label: string }[] = [
  { value: 'borrador', label: 'Borrador' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'aprobado', label: 'Aprobado' },
  { value: 'rechazado', label: 'Rechazado' },
]

export type PlazoUnidad = 'dias_habiles' | 'dias_corridos' | 'semanas' | 'meses'

export const PLAZO_UNIDADES: { value: PlazoUnidad; label: string; singular: string }[] = [
  { value: 'dias_habiles', label: 'días hábiles', singular: 'día hábil' },
  { value: 'dias_corridos', label: 'días corridos', singular: 'día corrido' },
  { value: 'semanas', label: 'semanas', singular: 'semana' },
  { value: 'meses', label: 'meses', singular: 'mes' },
]

/** Desde cuándo corre el plazo de entrega. */
export type PlazoDesde = 'documentacion_y_anticipo' | 'documentacion' | 'anticipo' | 'aprobacion'

export const PLAZO_DESDE: { value: PlazoDesde; label: string }[] = [
  { value: 'documentacion_y_anticipo', label: 'recibida la documentación y el anticipo' },
  { value: 'documentacion', label: 'recibida la documentación' },
  { value: 'anticipo', label: 'recibido el anticipo' },
  { value: 'aprobacion', label: 'aprobado el presupuesto' },
]

/** Texto del plazo para mostrar ("30 días hábiles a partir de recibida la documentación y el anticipo"); '' si no hay. */
export function textoPlazoEntrega(p: { plazoCantidad: number; plazoUnidad: PlazoUnidad; plazoDesde: PlazoDesde }): string {
  if (!p.plazoCantidad) return ''
  const unidad = PLAZO_UNIDADES.find((u) => u.value === p.plazoUnidad) ?? PLAZO_UNIDADES[0]
  const desde = PLAZO_DESDE.find((d) => d.value === p.plazoDesde) ?? PLAZO_DESDE[0]
  const n = p.plazoCantidad.toLocaleString('es-AR')
  return `${n} ${p.plazoCantidad === 1 ? unidad.singular : unidad.label} a partir de ${desde.label}`
}

export type Moneda = 'ARS' | 'USD'

export const MONEDAS: { value: Moneda; label: string }[] = [
  { value: 'ARS', label: 'Pesos (ARS) — actualiza por CAC' },
  { value: 'USD', label: 'Dólares (USD) — sin actualización' },
]

/** Etapa del plan de pagos. El monto sale del porcentaje sobre el total, así sobrevive a cambios de precios. */
export interface EtapaPago {
  id: string
  descripcion: string
  porcentaje: number
  /** Fecha (`YYYY-MM-DD`) en que se entregó el trabajo de la etapa y pasa a ser cobrable; '' si todavía no. */
  entregadaEl: string
}

export interface PresupuestoItem {
  id: string
  descripcion: string
  /** Unidad de la cantidad (m², u., gl., hs…). Opcional. */
  unidad: string
  cantidad: number
  precioUnitario: number
}

export interface PresupuestoSeccion {
  id: string
  titulo: string
  items: PresupuestoItem[]
}

export interface Presupuesto {
  id: string
  numero: number
  clienteId: string
  clienteNombre: string
  fecha: string
  validoHasta: string
  estado: EstadoPresupuesto
  secciones: PresupuestoSeccion[]
  /** Datos del proyecto (opcionales): se muestran en el PDF. */
  proyecto: string
  ubicacion: string
  /** Superficie en m² (0 si no aplica). */
  superficie: number
  descripcionTrabajo: string
  /** Plazo de entrega (0 si no se indica), su unidad y desde cuándo corre. */
  plazoCantidad: number
  plazoUnidad: PlazoUnidad
  plazoDesde: PlazoDesde
  notas: string
  /** Observaciones / alcance: qué incluye y qué no. Una línea por punto; cambian según el presupuesto. */
  observaciones: string[]
  moneda: Moneda
  /** Mes base de la cotización (`YYYY-MM`) para actualizar por índice CAC. Solo aplica en pesos. */
  mesBaseCac: string
  etapasPago: EtapaPago[]
  /** Revisión vigente: 0 es la versión original, cada nueva revisión suma 1. */
  revision: number
  /** Motivo de la revisión vigente (vacío en la revisión 0). */
  motivoRevision: string
  createdAt: number
  updatedAt: number
}

export type PresupuestoInput = Omit<
  Presupuesto,
  'id' | 'numero' | 'revision' | 'motivoRevision' | 'createdAt' | 'updatedAt'
>

/** Copia congelada de una revisión anterior, guardada en `presupuestos/{id}/revisiones/{revision}`. */
export interface PresupuestoRevision {
  revision: number
  motivoRevision: string
  clienteNombre: string
  fecha: string
  validoHasta: string
  estado: EstadoPresupuesto
  secciones: PresupuestoSeccion[]
  proyecto: string
  ubicacion: string
  superficie: number
  descripcionTrabajo: string
  plazoCantidad: number
  plazoUnidad: PlazoUnidad
  plazoDesde: PlazoDesde
  notas: string
  observaciones: string[]
  moneda: Moneda
  mesBaseCac: string
  etapasPago: EtapaPago[]
  /** Momento en que esta revisión fue reemplazada por la siguiente. */
  archivadaEn: number
}

/** Lo mínimo que hace falta para mostrar o exportar una versión (vigente o archivada). */
export type PresupuestoVersion = Pick<
  Presupuesto,
  | 'numero'
  | 'revision'
  | 'clienteId'
  | 'clienteNombre'
  | 'fecha'
  | 'validoHasta'
  | 'estado'
  | 'secciones'
  | 'proyecto'
  | 'ubicacion'
  | 'superficie'
  | 'descripcionTrabajo'
  | 'plazoCantidad'
  | 'plazoUnidad'
  | 'plazoDesde'
  | 'notas'
  | 'observaciones'
  | 'moneda'
  | 'mesBaseCac'
  | 'etapasPago'
>

/** Servicio frecuente del catálogo: se agrega como ítem a un presupuesto y después se ajusta ahí. */
export interface CatalogoItem {
  id: string
  descripcion: string
  unidad: string
  /** Precio de referencia (sin moneda: se ajusta en cada presupuesto). */
  precioUnitario: number
}

/** Observaciones de uso frecuente: se agregan con un clic y se pueden editar en cada presupuesto. */
export const OBSERVACIONES_SUGERIDAS: string[] = [
  'Incluye memoria de cálculo y/o informes.',
  'Incluye planillas de cómputos de materiales.',
  'La documentación es entregada en formato .PDF y/o .DWG.',
  'Incluye diseño y/o cálculo de escaleras y pasarelas.',
  'No se contemplan visitas a obra o mediciones.',
  'No incluye presentaciones en entidades o colegios.',
  'No incluye estudios de suelos. Deberá ser provisto antes de comenzar las tareas.',
]

/**
 * Código del presupuesto: `PP-001` para la versión original y `PP-001-R2` desde la revisión 1.
 * Sin revisión, es el código base que identifica al presupuesto en toda la app.
 */
export function codigoPresupuesto(numero: number, revision = 0): string {
  const base = `PP-${String(numero).padStart(3, '0')}`
  return revision > 0 ? `${base}-R${revision}` : base
}

export function revisionLabel(revision: number): string {
  return `Rev. ${revision}`
}

export function nuevoItem(): PresupuestoItem {
  return { id: crypto.randomUUID(), descripcion: '', unidad: '', cantidad: 1, precioUnitario: 0 }
}

export function nuevaEtapa(descripcion = '', porcentaje = 0): EtapaPago {
  return { id: crypto.randomUUID(), descripcion, porcentaje, entregadaEl: '' }
}

/** Mes anterior a la fecha dada (`YYYY-MM-DD` o `YYYY-MM`), en formato `YYYY-MM`. */
export function mesAnterior(fecha: string): string {
  const [year, month] = fecha.split('-').map(Number)
  const d = new Date(year, month - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function nuevaSeccion(): PresupuestoSeccion {
  return { id: crypto.randomUUID(), titulo: '', items: [nuevoItem()] }
}

export function emptyPresupuestoInput(): PresupuestoInput {
  return {
    clienteId: '',
    clienteNombre: '',
    fecha: new Date().toISOString().slice(0, 10),
    validoHasta: '',
    estado: 'borrador',
    secciones: [nuevaSeccion()],
    proyecto: '',
    ubicacion: '',
    superficie: 0,
    descripcionTrabajo: '',
    plazoCantidad: 0,
    plazoUnidad: 'dias_habiles',
    plazoDesde: 'documentacion_y_anticipo',
    notas: '',
    observaciones: [],
    moneda: 'ARS',
    // Se carga a mano: es el mes al que corresponden los precios cotizados.
    mesBaseCac: '',
    etapasPago: [nuevaEtapa('Anticipo', 50), nuevaEtapa('Al finalizar el trabajo', 50)],
  }
}

export function calcularSubtotalSeccion(seccion: PresupuestoSeccion): number {
  return seccion.items.reduce((sum, item) => sum + item.cantidad * item.precioUnitario, 0)
}

export function calcularTotalPresupuesto(secciones: PresupuestoSeccion[]): number {
  return secciones.reduce((sum, seccion) => sum + calcularSubtotalSeccion(seccion), 0)
}

export function montoEtapa(total: number, etapa: EtapaPago): number {
  return (total * etapa.porcentaje) / 100
}

export function sumaPorcentajes(etapas: EtapaPago[]): number {
  return etapas.reduce((sum, e) => sum + e.porcentaje, 0)
}

export function actualizaPorCac(presupuesto: Pick<Presupuesto, 'moneda' | 'mesBaseCac'>): boolean {
  return presupuesto.moneda === 'ARS' && Boolean(presupuesto.mesBaseCac)
}

export function estadoBadgeVariant(estado: EstadoPresupuesto): 'default' | 'primary' | 'success' | 'destructive' {
  switch (estado) {
    case 'aprobado':
      return 'success'
    case 'enviado':
      return 'primary'
    case 'rechazado':
      return 'destructive'
    default:
      return 'default'
  }
}

export function estadoLabel(estado: EstadoPresupuesto): string {
  return ESTADOS_PRESUPUESTO.find((e) => e.value === estado)?.label ?? estado
}
