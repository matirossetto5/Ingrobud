import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { useClientes } from '@/hooks/useClientes'
import { useCatalogo, useObservacionesFrecuentes } from '@/hooks/useConfig'
import { usePresupuesto, useCreatePresupuesto, useUpdatePresupuesto } from '@/hooks/usePresupuestos'
import {
  ESTADOS_PRESUPUESTO,
  MONEDAS,
  calcularSubtotalSeccion,
  calcularTotalPresupuesto,
  emptyPresupuestoInput,
  nuevaSeccion,
  nuevoItem,
  sumaPorcentajes,
  type Moneda,
  type PresupuestoInput,
  type PlazoUnidad,
  type PlazoDesde,
  PLAZO_UNIDADES,
  PLAZO_DESDE,
  textoPlazoEntrega,
  type PresupuestoSeccion,
  revisionLabel, codigoPresupuesto } from '@/types/presupuesto'
import { formatCurrency, formatMes } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NumberInput } from '@/components/ui/number-input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { EtapasPagoEditor } from '@/components/presupuestos/EtapasPagoEditor'

export function PresupuestoFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const { data: clientes } = useClientes()
  const { data: presupuesto, isLoading } = usePresupuesto(id)
  // /presupuestos/nuevo?copiar=<id>: arranca con el contenido de otro presupuesto, sin consumir número hasta guardar.
  const copiarId = isEdit ? undefined : (searchParams.get('copiar') ?? undefined)
  const { data: origenCopia, isLoading: cargandoCopia } = usePresupuesto(copiarId)
  const { data: catalogoData } = useCatalogo()
  const catalogo = catalogoData ?? []
  const createPresupuesto = useCreatePresupuesto()
  const updatePresupuesto = useUpdatePresupuesto()

  // Desde la ficha del cliente se llega con ?cliente=<id> para que ya venga elegido.
  const [form, setForm] = useState<PresupuestoInput>(() => ({
    ...emptyPresupuestoInput(),
    clienteId: isEdit ? '' : (searchParams.get('cliente') ?? ''),
  }))
  const [error, setError] = useState<string | null>(null)
  const { data: frecuentesData } = useObservacionesFrecuentes()
  const frecuentes = frecuentesData ?? []

  useEffect(() => {
    if (presupuesto) {
      setForm({
        clienteId: presupuesto.clienteId,
        clienteNombre: presupuesto.clienteNombre,
        fecha: presupuesto.fecha,
        validoHasta: presupuesto.validoHasta,
        estado: presupuesto.estado,
        secciones: presupuesto.secciones,
        proyecto: presupuesto.proyecto,
        ubicacion: presupuesto.ubicacion,
        superficie: presupuesto.superficie,
        descripcionTrabajo: presupuesto.descripcionTrabajo,
        plazoCantidad: presupuesto.plazoCantidad,
        plazoUnidad: presupuesto.plazoUnidad,
        plazoDesde: presupuesto.plazoDesde,
        notas: presupuesto.notas,
        observaciones: presupuesto.observaciones,
        moneda: presupuesto.moneda,
        mesBaseCac: presupuesto.mesBaseCac,
        etapasPago: presupuesto.etapasPago,
      })
    }
  }, [presupuesto])

  useEffect(() => {
    if (!origenCopia) return
    setForm({
      clienteId: origenCopia.clienteId,
      clienteNombre: origenCopia.clienteNombre,
      fecha: new Date().toISOString().slice(0, 10),
      validoHasta: '',
      estado: 'borrador',
      secciones: origenCopia.secciones.map((s) => ({
        ...s,
        id: crypto.randomUUID(),
        items: s.items.map((i) => ({ ...i, id: crypto.randomUUID() })),
      })),
      proyecto: origenCopia.proyecto,
      ubicacion: origenCopia.ubicacion,
      superficie: origenCopia.superficie,
      descripcionTrabajo: origenCopia.descripcionTrabajo,
      plazoCantidad: origenCopia.plazoCantidad,
      plazoUnidad: origenCopia.plazoUnidad,
      plazoDesde: origenCopia.plazoDesde,
      notas: origenCopia.notas,
      observaciones: origenCopia.observaciones,
      moneda: origenCopia.moneda,
      // Los precios copiados están a valores del mes base original: hay que confirmar el mes de la nueva cotización.
      mesBaseCac: '',
      etapasPago: origenCopia.etapasPago.map((e) => ({ ...e, id: crypto.randomUUID(), entregadaEl: '' })),
    })
  }, [origenCopia])

  // El nombre se completa cuando llegan los clientes (preselección por ?cliente=).
  if (form.clienteId && !form.clienteNombre && clientes) {
    const cliente = clientes.find((c) => c.id === form.clienteId)
    if (cliente) setForm((f) => ({ ...f, clienteNombre: cliente.nombre }))
  }

  if ((isEdit && isLoading) || (copiarId && cargandoCopia)) {
    return <p className="text-sm text-muted-foreground">Cargando presupuesto…</p>
  }

  function update<K extends keyof PresupuestoInput>(key: K, value: PresupuestoInput[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function updateCliente(clienteId: string) {
    if (!clienteId) return
    const cliente = clientes?.find((c) => c.id === clienteId)
    setForm((f) => ({ ...f, clienteId, clienteNombre: cliente?.nombre ?? '' }))
  }

  function updateSecciones(updater: (secciones: PresupuestoSeccion[]) => PresupuestoSeccion[]) {
    setForm((f) => ({ ...f, secciones: updater(f.secciones) }))
  }

  function addSeccion() {
    updateSecciones((secciones) => [...secciones, nuevaSeccion()])
  }

  function removeSeccion(seccionId: string) {
    updateSecciones((secciones) => secciones.filter((s) => s.id !== seccionId))
  }

  function updateSeccionTitulo(seccionId: string, titulo: string) {
    updateSecciones((secciones) => secciones.map((s) => (s.id === seccionId ? { ...s, titulo } : s)))
  }

  function addItem(seccionId: string) {
    updateSecciones((secciones) =>
      secciones.map((s) => (s.id === seccionId ? { ...s, items: [...s.items, nuevoItem()] } : s)),
    )
  }

  function addDelCatalogo(seccionId: string, catalogoId: string) {
    const servicio = catalogo.find((c) => c.id === catalogoId)
    if (!servicio) return
    const nuevo = { ...nuevoItem(), descripcion: servicio.descripcion, unidad: servicio.unidad, precioUnitario: servicio.precioUnitario }
    updateSecciones((secciones) =>
      secciones.map((s) => {
        if (s.id !== seccionId) return s
        // Si la sección solo tiene el ítem vacío del principio, lo reemplaza.
        const soloVacio = s.items.length === 1 && !s.items[0].descripcion && s.items[0].precioUnitario === 0
        return { ...s, items: soloVacio ? [nuevo] : [...s.items, nuevo] }
      }),
    )
  }

  function removeItem(seccionId: string, itemId: string) {
    updateSecciones((secciones) =>
      secciones.map((s) => (s.id === seccionId ? { ...s, items: s.items.filter((i) => i.id !== itemId) } : s)),
    )
  }

  function updateItem(
    seccionId: string,
    itemId: string,
    patch: Partial<{ descripcion: string; unidad: string; cantidad: number; precioUnitario: number }>,
  ) {
    updateSecciones((secciones) =>
      secciones.map((s) =>
        s.id === seccionId
          ? { ...s, items: s.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)) }
          : s,
      ),
    )
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.clienteId) {
      setError('Elegí un cliente.')
      return
    }
    if (form.secciones.every((s) => s.items.every((i) => !i.descripcion.trim()))) {
      setError('Agregá al menos un ítem con descripción.')
      return
    }
    if (form.etapasPago.length > 0 && Math.abs(sumaPorcentajes(form.etapasPago) - 100) > 0.01) {
      setError('Los porcentajes de las etapas de pago tienen que sumar 100%.')
      return
    }
    if (form.moneda === 'ARS' && !form.mesBaseCac) {
      setError('Indicá el mes base para la actualización por CAC.')
      return
    }
    setError(null)
    const input = { ...form, observaciones: form.observaciones.map((o) => o.trim()).filter(Boolean) }
    try {
      if (isEdit && id) {
        await updatePresupuesto.mutateAsync({ id, input })
        navigate(`/presupuestos/${id}`)
      } else {
        const newId = await createPresupuesto.mutateAsync(input)
        navigate(`/presupuestos/${newId}`)
      }
    } catch {
      setError('No se pudo guardar el presupuesto. Intentá de nuevo.')
    }
  }

  const total = calcularTotalPresupuesto(form.secciones)
  const submitting = createPresupuesto.isPending || updatePresupuesto.isPending

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {isEdit && presupuesto
            ? `Editar presupuesto ${codigoPresupuesto(presupuesto.numero)} — ${revisionLabel(presupuesto.revision)}`
            : 'Nuevo presupuesto'}
        </h1>
        <p className="text-muted-foreground">Armá el presupuesto por secciones e ítems.</p>
      </div>

      {presupuesto && presupuesto.estado !== 'borrador' && (
        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">
            Este presupuesto ya está <span className="font-medium text-foreground">{presupuesto.estado}</span>. Si
            vas a cambiar el contenido que vio el cliente, conviene crear una{' '}
            <span className="font-medium text-foreground">nueva revisión</span> desde el detalle, así la versión
            presentada queda guardada en el historial.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="grid gap-4 p-6 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cliente">Cliente *</Label>
            <Select value={form.clienteId} onValueChange={updateCliente}>
              <SelectTrigger id="cliente">
                <SelectValue placeholder="Elegí un cliente" />
              </SelectTrigger>
              <SelectContent>
                {(clientes ?? []).map((cliente) => (
                  <SelectItem key={cliente.id} value={cliente.id}>
                    {cliente.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="estado">Estado</Label>
            {/* Radix Select emite '' cuando `value` cambia desde afuera (p. ej. al refrescar tras crear una revisión). */}
            <Select value={form.estado} onValueChange={(v) => v && update('estado', v as PresupuestoInput['estado'])}>
              <SelectTrigger id="estado">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ESTADOS_PRESUPUESTO.map((e) => (
                  <SelectItem key={e.value} value={e.value}>
                    {e.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fecha">Fecha</Label>
            <Input id="fecha" type="date" value={form.fecha} onChange={(e) => update('fecha', e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="validoHasta">Válido hasta</Label>
            <Input
              id="validoHasta"
              type="date"
              value={form.validoHasta}
              onChange={(e) => update('validoHasta', e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="moneda">Moneda</Label>
            {/* Ver nota sobre Radix Select y '' en el selector de estado. */}
            <Select value={form.moneda} onValueChange={(v) => v && update('moneda', v as Moneda)}>
              <SelectTrigger id="moneda">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONEDAS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="proyecto">Proyecto</Label>
            <Input id="proyecto" value={form.proyecto} onChange={(e) => update('proyecto', e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ubicacion">Ubicación</Label>
            <Input id="ubicacion" value={form.ubicacion} onChange={(e) => update('ubicacion', e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="superficie">Superficie (m², opcional)</Label>
            <NumberInput
              id="superficie"
              value={form.superficie || 0}
              placeholder="Sin superficie"
              onValueChange={(v) => update('superficie', v)}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="descripcionTrabajo">Descripción del trabajo</Label>
            <Textarea
              id="descripcionTrabajo"
              value={form.descripcionTrabajo}
              onChange={(e) => update('descripcionTrabajo', e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="plazoCantidad">Plazo de entrega</Label>
            <div className="grid grid-cols-12 gap-2">
              <NumberInput
                id="plazoCantidad"
                className="col-span-3 sm:col-span-2"
                placeholder="—"
                value={form.plazoCantidad}
                onValueChange={(v) => update('plazoCantidad', v)}
              />
              <select
                aria-label="Unidad del plazo"
                className="col-span-9 h-10 rounded-md border border-border bg-background px-2 text-sm sm:col-span-3"
                value={form.plazoUnidad}
                onChange={(e) => update('plazoUnidad', e.target.value as PlazoUnidad)}
              >
                {PLAZO_UNIDADES.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Desde cuándo corre el plazo"
                className="col-span-12 h-10 rounded-md border border-border bg-background px-2 text-sm sm:col-span-7"
                value={form.plazoDesde}
                onChange={(e) => update('plazoDesde', e.target.value as PlazoDesde)}
              >
                {PLAZO_DESDE.map((d) => (
                  <option key={d.value} value={d.value}>
                    a partir de {d.label}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-muted-foreground">
              {textoPlazoEntrega(form)
                ? `En el presupuesto: “Plazo de entrega: ${textoPlazoEntrega(form)}.”`
                : 'Dejalo vacío si no querés indicar plazo.'}
            </p>
          </div>
          {form.moneda === 'ARS' && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mesBaseCac">Mes base (índice CAC)</Label>
              <Input
                id="mesBaseCac"
                type="month"
                value={form.mesBaseCac}
                onChange={(e) => update('mesBaseCac', e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Precios a valores de {formatMes(form.mesBaseCac) || '—'}. Lo que quede pendiente se actualiza por CAC al
                cobrarse.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        {form.secciones.map((seccion, index) => (
          <Card key={seccion.id}>
            <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
              <div className="flex-1">
                <Input
                  placeholder={`Título de la sección ${index + 1}`}
                  value={seccion.titulo}
                  onChange={(e) => updateSeccionTitulo(seccion.id, e.target.value)}
                />
              </div>
              {form.secciones.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Eliminar sección"
                  onClick={() => removeSeccion(seccion.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {seccion.items.map((item) => (
                <div key={item.id} className="flex flex-col gap-2 rounded-md border border-border/60 p-3">
                  <div className="flex items-start gap-2">
                    <Textarea
                      className="min-h-10 flex-1"
                      rows={1}
                      placeholder="Descripción del ítem"
                      aria-label="Descripción del ítem"
                      value={item.descripcion}
                      onChange={(e) => updateItem(seccion.id, item.id, { descripcion: e.target.value })}
                    />
                    {seccion.items.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Eliminar ítem"
                        onClick={() => removeItem(seccion.id, item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-12 gap-2">
                    <label className="col-span-3 flex flex-col gap-1 text-xs text-muted-foreground sm:col-span-2">
                      Cantidad
                      <NumberInput
                        value={item.cantidad}
                        onValueChange={(v) => updateItem(seccion.id, item.id, { cantidad: v })}
                      />
                    </label>
                    <label className="col-span-3 flex flex-col gap-1 text-xs text-muted-foreground sm:col-span-2">
                      Unidad
                      <Input
                        placeholder="m², gl…"
                        value={item.unidad}
                        onChange={(e) => updateItem(seccion.id, item.id, { unidad: e.target.value })}
                      />
                    </label>
                    <label className="col-span-6 flex flex-col gap-1 text-xs text-muted-foreground sm:col-span-4">
                      Precio unitario
                      <NumberInput
                        value={item.precioUnitario}
                        onValueChange={(v) => updateItem(seccion.id, item.id, { precioUnitario: v })}
                      />
                    </label>
                    <div className="col-span-12 flex flex-col justify-end text-right text-sm sm:col-span-4 sm:pb-2.5">
                      <span className="text-xs text-muted-foreground">Importe</span>
                      <span className="font-medium">{formatCurrency(item.cantidad * item.precioUnitario, form.moneda)}</span>
                    </div>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between">
                <Button type="button" variant="outline" size="sm" onClick={() => addItem(seccion.id)}>
                  <Plus className="h-4 w-4" />
                  Ítem
                </Button>
                {catalogo.length > 0 && (
                  <select
                    aria-label="Agregar del catálogo"
                    className="h-9 max-w-[16rem] rounded-md border border-border bg-background px-2 text-sm"
                    value=""
                    onChange={(e) => e.target.value && addDelCatalogo(seccion.id, e.target.value)}
                  >
                    <option value="">+ Del catálogo…</option>
                    {catalogo.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.descripcion}
                      </option>
                    ))}
                  </select>
                )}
                <p className="text-sm text-muted-foreground">
                  Subtotal:{' '}
                  <span className="font-medium text-foreground">
                    {formatCurrency(calcularSubtotalSeccion(seccion), form.moneda)}
                  </span>
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
        <Button type="button" variant="outline" onClick={addSeccion} className="self-start">
          <Plus className="h-4 w-4" />
          Sección
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Forma de pago</CardTitle>
          <p className="text-sm text-muted-foreground">
            Etapas de pago con su porcentaje o monto. Podés cargar cualquiera de los dos.
          </p>
        </CardHeader>
        <CardContent>
          <EtapasPagoEditor
            etapas={form.etapasPago}
            total={total}
            moneda={form.moneda}
            onChange={(etapasPago) => update('etapasPago', etapasPago)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Observaciones</CardTitle>
          <p className="text-sm text-muted-foreground">
            Alcance del trabajo: qué incluye y qué no. Se imprimen en el PDF y las podés ajustar en cada presupuesto.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {form.observaciones.map((obs, i) => (
            <div key={i} className="flex items-start gap-2">
              <Textarea
                rows={1}
                value={obs}
                onChange={(e) =>
                  update(
                    'observaciones',
                    form.observaciones.map((o, j) => (j === i ? e.target.value : o)),
                  )
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Quitar observación"
                onClick={() => update('observaciones', form.observaciones.filter((_, j) => j !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={() => update('observaciones', [...form.observaciones, ''])}
          >
            <Plus className="h-4 w-4" />
            Observación
          </Button>
          {frecuentes.some((o) => !form.observaciones.includes(o)) && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">Agregar frecuentes (se administran en Configuración):</p>
              <div className="flex flex-wrap gap-2">
                {frecuentes.filter((o) => !form.observaciones.includes(o)).map((o) => (
                  <Button
                    key={o}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto whitespace-normal text-left font-normal"
                    onClick={() => update('observaciones', [...form.observaciones.filter(Boolean), o])}
                  >
                    + {o}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-4 p-6">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="notas">Notas</Label>
            <Textarea id="notas" value={form.notas} onChange={(e) => update('notas', e.target.value)} />
          </div>
          <div className="flex items-center justify-end gap-2 text-lg font-semibold">
            Total: {formatCurrency(total, form.moneda)}
          </div>
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => navigate(-1)}>
          Cancelar
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}
