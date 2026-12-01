import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useCatalogo, useObservacionesFrecuentes, useSaveCatalogo, useSaveObservacionesFrecuentes } from '@/hooks/useConfig'
import { Input } from '@/components/ui/input'
import {
  descargarCopiaCompleta,
  exportarClientesCsv,
  exportarPagosCsv,
  exportarPresupuestosCsv,
} from '@/lib/backup'
import type { CatalogoItem } from '@/types/presupuesto'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

function CatalogoCard() {
  const { data, isLoading, isError } = useCatalogo()
  const guardar = useSaveCatalogo()
  const [lista, setLista] = useState<CatalogoItem[]>([])
  const [guardado, setGuardado] = useState(false)

  useEffect(() => {
    if (data) setLista(data)
  }, [data])

  function cambiar(id: string, patch: Partial<CatalogoItem>) {
    setGuardado(false)
    setLista((l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i)))
  }

  async function handleGuardar() {
    setGuardado(false)
    await guardar.mutateAsync(lista.filter((i) => i.descripcion.trim()).map((i) => ({ ...i, descripcion: i.descripcion.trim() })))
    setGuardado(true)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Catálogo de servicios</CardTitle>
        <p className="text-sm text-muted-foreground">
          Servicios que repetís en tus presupuestos. En cada sección podés agregarlos como ítem y ajustar cantidad y
          precio. El precio es una referencia: no tiene moneda y se puede cambiar en cada presupuesto.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {isLoading && <p className="text-sm text-muted-foreground">Cargando…</p>}
        {isError && <p className="text-sm text-destructive">No se pudo cargar el catálogo.</p>}
        {lista.map((item) => (
          <div key={item.id} className="grid grid-cols-12 gap-2">
            <Textarea
              rows={1}
              className="col-span-12 sm:col-span-6"
              placeholder="Descripción del servicio"
              value={item.descripcion}
              onChange={(e) => cambiar(item.id, { descripcion: e.target.value })}
            />
            <Input
              className="col-span-5 sm:col-span-2"
              placeholder="Unidad"
              value={item.unidad}
              onChange={(e) => cambiar(item.id, { unidad: e.target.value })}
            />
            <Input
              className="col-span-5 sm:col-span-3"
              type="number"
              min={0}
              step="any"
              placeholder="Precio unit."
              value={item.precioUnitario}
              onChange={(e) => cambiar(item.id, { precioUnitario: Number(e.target.value) })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Quitar servicio"
              className="col-span-2 sm:col-span-1"
              onClick={() => {
                setGuardado(false)
                setLista(lista.filter((i) => i.id !== item.id))
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLista([...lista, { id: crypto.randomUUID(), descripcion: '', unidad: '', precioUnitario: 0 }])}
          >
            <Plus className="h-4 w-4" />
            Servicio
          </Button>
          <Button type="button" onClick={handleGuardar} disabled={guardar.isPending || isLoading || isError}>
            {guardar.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
          {guardado && <span className="text-sm text-muted-foreground">Guardado.</span>}
          {guardar.isError && <span className="text-sm text-destructive">No se pudo guardar.</span>}
        </div>
      </CardContent>
    </Card>
  )
}

function CopiaDeSeguridadCard() {
  const [trabajando, setTrabajando] = useState(false)
  const [mensaje, setMensaje] = useState<string | null>(null)

  async function ejecutar(nombre: string, accion: () => Promise<void>) {
    setTrabajando(true)
    setMensaje(null)
    try {
      await accion()
      setMensaje(`${nombre}: descargado.`)
    } catch {
      setMensaje(`No se pudo generar: ${nombre}. Revisá la conexión e intentá de nuevo.`)
    } finally {
      setTrabajando(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Copia de seguridad</CardTitle>
        <p className="text-sm text-muted-foreground">
          La copia completa guarda todo (clientes, presupuestos con sus revisiones, pagos, índices CAC y configuración)
          en un archivo. Los CSV se abren en Excel para revisar o analizar. Conviene bajar una copia completa cada tanto.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Button disabled={trabajando} onClick={() => ejecutar('Copia completa', descargarCopiaCompleta)}>
            Copia completa (.json)
          </Button>
          <Button variant="outline" disabled={trabajando} onClick={() => ejecutar('Clientes', exportarClientesCsv)}>
            Clientes (Excel)
          </Button>
          <Button variant="outline" disabled={trabajando} onClick={() => ejecutar('Presupuestos', exportarPresupuestosCsv)}>
            Presupuestos (Excel)
          </Button>
          <Button variant="outline" disabled={trabajando} onClick={() => ejecutar('Pagos', exportarPagosCsv)}>
            Pagos (Excel)
          </Button>
        </div>
        {mensaje && <p className="text-sm text-muted-foreground">{mensaje}</p>}
      </CardContent>
    </Card>
  )
}

export function ConfiguracionPage() {
  const { data, isLoading, isError } = useObservacionesFrecuentes()
  const guardar = useSaveObservacionesFrecuentes()
  const [lista, setLista] = useState<string[]>([])
  const [guardado, setGuardado] = useState(false)

  useEffect(() => {
    if (data) setLista(data)
  }, [data])

  async function handleGuardar() {
    setGuardado(false)
    await guardar.mutateAsync(lista.map((o) => o.trim()).filter(Boolean))
    setGuardado(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Configuración</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Observaciones frecuentes</CardTitle>
          <p className="text-sm text-muted-foreground">
            Frases de alcance que ofrece el presupuesto para agregar con un clic (qué incluye y qué no). Después se
            pueden editar en cada presupuesto sin afectar esta lista.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {isLoading && <p className="text-sm text-muted-foreground">Cargando…</p>}
          {isError && <p className="text-sm text-destructive">No se pudo cargar la configuración.</p>}
          {lista.map((obs, i) => (
            <div key={i} className="flex items-start gap-2">
              <Textarea
                rows={1}
                value={obs}
                onChange={(e) => {
                  setGuardado(false)
                  setLista(lista.map((o, j) => (j === i ? e.target.value : o)))
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Quitar observación"
                onClick={() => {
                  setGuardado(false)
                  setLista(lista.filter((_, j) => j !== i))
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" onClick={() => setLista([...lista, ''])}>
              <Plus className="h-4 w-4" />
              Observación
            </Button>
            <Button type="button" onClick={handleGuardar} disabled={guardar.isPending || isLoading || isError}>
              {guardar.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
            {guardado && <span className="text-sm text-muted-foreground">Guardado.</span>}
            {guardar.isError && <span className="text-sm text-destructive">No se pudo guardar.</span>}
          </div>
        </CardContent>
      </Card>
      <CatalogoCard />
      <CopiaDeSeguridadCard />
    </div>
  )
}
