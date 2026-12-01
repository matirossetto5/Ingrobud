import type { jsPDF } from 'jspdf'
import { EMPRESA } from '@/lib/empresa'
import logoUrl from '@/assets/brand/logo-lockup-pdf.png'

// Piezas compartidas por los PDF que se entregan al cliente (presupuestos y recibos).

export type JsPdfWithAutoTable = jsPDF & { lastAutoTable: { finalY: number } }

export const PAGE_WIDTH = 210
export const PAGE_HEIGHT = 297
export const MARGIN_X = 14
export const RIGHT = PAGE_WIDTH - MARGIN_X
export const INK: [number, number, number] = [8, 6, 13]
export const MUTED: [number, number, number] = [113, 113, 122]
export const SOFT: [number, number, number] = [244, 244, 245]
export const LOGO_ASPECT = 900 / 204

/** Alinea a la derecha encabezado y celdas de las columnas numéricas. */
export function alinearDerecha(columnas: number[]) {
  return (data: { column: { index: number }; cell: { styles: { halign?: string } } }) => {
    if (columnas.includes(data.column.index)) data.cell.styles.halign = 'right'
  }
}

export function cargarLogo(): Promise<string | null> {
  return cargarImagen(logoUrl)
}

/** Imagen como data URL; null si no se puede descargar (p. ej. sin conexión). */
export async function cargarImagen(url: string): Promise<string | null> {
  try {
    const blob = await (await fetch(url)).blob()
    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

/** Logo a la izquierda, datos de contacto a la derecha y una línea. Devuelve la Y siguiente. */
export function dibujarEncabezado(doc: jsPDF, logo: string | null): number {
  let cursorY = 14
  const logoHeight = 12
  if (logo) {
    doc.addImage(logo, 'PNG', MARGIN_X, cursorY, logoHeight * LOGO_ASPECT, logoHeight)
  } else {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.text(EMPRESA.nombre.toUpperCase(), MARGIN_X, cursorY + 9)
  }
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...MUTED)
  const contacto = [EMPRESA.rubro, EMPRESA.telefono, EMPRESA.email, `${EMPRESA.instagram} · ${EMPRESA.ubicacion}`]
  contacto.forEach((linea, i) => doc.text(linea, RIGHT, cursorY + 2.5 + i * 3.8, { align: 'right' }))

  cursorY += logoHeight + 6
  doc.setDrawColor(...INK)
  doc.setLineWidth(0.6)
  doc.line(MARGIN_X, cursorY, RIGHT, cursorY)
  doc.setTextColor(...INK)
  return cursorY
}

/** Pie en todas las páginas: firma profesional y numeración. */
export function dibujarPie(doc: jsPDF, desdePagina = 1): void {
  const paginas = doc.getNumberOfPages()
  for (let i = desdePagina; i <= paginas; i++) {
    doc.setPage(i)
    doc.setDrawColor(228, 228, 231)
    doc.setLineWidth(0.3)
    doc.line(MARGIN_X, PAGE_HEIGHT - 16, RIGHT, PAGE_HEIGHT - 16)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    doc.text(`${EMPRESA.responsable} — ${EMPRESA.titulo} · ${EMPRESA.nombre}`, MARGIN_X, PAGE_HEIGHT - 11)
    doc.text(`Página ${i} de ${paginas}`, RIGHT, PAGE_HEIGHT - 11, { align: 'right' })
  }
}

export interface ImagenRecortada {
  dataUrl: string
  /** Ancho / alto de la imagen ya recortada. */
  aspecto: number
}

/**
 * Descarga una imagen con transparencia, le recorta el margen vacío y la achica a `anchoMax` px.
 * Los logos originales son enormes (miles de px con mucho margen): embebidos tal cual el PDF pesa decenas de MB.
 */
export async function cargarImagenRecortada(url: string, anchoMax = 900): Promise<ImagenRecortada | null> {
  try {
    const blob = await (await fetch(url)).blob()
    const bitmap = await createImageBitmap(blob)
    const lienzo = document.createElement('canvas')
    lienzo.width = bitmap.width
    lienzo.height = bitmap.height
    const ctx = lienzo.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(bitmap, 0, 0)
    const { data, width, height } = ctx.getImageData(0, 0, bitmap.width, bitmap.height)
    let minX = width, minY = height, maxX = -1, maxY = -1
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 8) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    if (maxX < 0) return null
    const w = maxX - minX + 1
    const h = maxY - minY + 1
    const escala = Math.min(1, anchoMax / w)
    const salida = document.createElement('canvas')
    salida.width = Math.round(w * escala)
    salida.height = Math.round(h * escala)
    salida.getContext('2d')!.drawImage(lienzo, minX, minY, w, h, 0, 0, salida.width, salida.height)
    return { dataUrl: salida.toDataURL('image/png'), aspecto: w / h }
  } catch {
    return null
  }
}
