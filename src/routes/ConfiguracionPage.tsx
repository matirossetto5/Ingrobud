import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useObservacionesFrecuentes, useSaveObservacionesFrecuentes } from '@/hooks/useConfig'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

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
    </div>
  )
}
