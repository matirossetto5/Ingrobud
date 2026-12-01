import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { OBSERVACIONES_SUGERIDAS } from '@/types/presupuesto'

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
