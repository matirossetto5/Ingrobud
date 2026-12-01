import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { OBSERVACIONES_SUGERIDAS, type CatalogoItem } from '@/types/presupuesto'

const REF = ['config', 'presupuestos'] as const

function requireDb() {
  if (!db) throw new Error('Firebase no está configurado.')
  return db
}

/** Observaciones frecuentes guardadas en la configuración; si nunca se guardaron, las de fábrica. */
export async function getObservacionesFrecuentes(): Promise<string[]> {
  const snap = await getDoc(doc(requireDb(), ...REF))
  const guardadas = snap.exists() ? (snap.data().observacionesFrecuentes as string[] | undefined) : undefined
  return guardadas ?? OBSERVACIONES_SUGERIDAS
}

export async function saveObservacionesFrecuentes(observaciones: string[]): Promise<void> {
  await setDoc(doc(requireDb(), ...REF), { observacionesFrecuentes: observaciones }, { merge: true })
}

export async function getCatalogo(): Promise<CatalogoItem[]> {
  const snap = await getDoc(doc(requireDb(), ...REF))
  return (snap.exists() ? (snap.data().catalogo as CatalogoItem[] | undefined) : undefined) ?? []
}

export async function saveCatalogo(catalogo: CatalogoItem[]): Promise<void> {
  await setDoc(doc(requireDb(), ...REF), { catalogo }, { merge: true })
}
