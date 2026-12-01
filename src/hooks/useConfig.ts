import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getCatalogo, getObservacionesFrecuentes, saveCatalogo, saveObservacionesFrecuentes } from '@/lib/config'
import type { CatalogoItem } from '@/types/presupuesto'

const key = ['config', 'observaciones'] as const

export function useObservacionesFrecuentes() {
  return useQuery({ queryKey: key, queryFn: getObservacionesFrecuentes })
}

export function useSaveObservacionesFrecuentes() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (observaciones: string[]) => saveObservacionesFrecuentes(observaciones),
    onSuccess: (_, observaciones) => queryClient.setQueryData(key, observaciones),
  })
}

const catalogoKey = ['config', 'catalogo'] as const

export function useCatalogo() {
  return useQuery({ queryKey: catalogoKey, queryFn: getCatalogo })
}

export function useSaveCatalogo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (catalogo: CatalogoItem[]) => saveCatalogo(catalogo),
    onSuccess: (_, catalogo) => queryClient.setQueryData(catalogoKey, catalogo),
  })
}
