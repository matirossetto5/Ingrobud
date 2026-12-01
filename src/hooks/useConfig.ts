import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getObservacionesFrecuentes, saveObservacionesFrecuentes } from '@/lib/config'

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
