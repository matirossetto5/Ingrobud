import type { PresupuestoVersion } from '@/types/presupuesto'
import { calcularTotalPresupuesto, codigoPresupuesto, estadoLabel, montoEtapa, textoPlazoEntrega } from '@/types/presupuesto'
import { EMPRESA } from '@/lib/empresa'
import logoOscuroUrl from '@/assets/brand/logo-lockup-dark-bg.png'
import { textoActualizacion } from '@/lib/condiciones'
import { getCliente } from '@/lib/clientes'
import { formatCurrency, formatDate, formatPorcentaje } from '@/lib/utils'
import {
  INK,
  MARGIN_X,
  MUTED,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  RIGHT,
  SOFT,
  alinearDerecha,
  cargarImagenRecortada,
  cargarLogo,
  dibujarEncabezado,
  dibujarPie,
  type JsPdfWithAutoTable,
} from '@/lib/pdfComun'

async function construirPdf(presupuesto: PresupuestoVersion): Promise<{ doc: JsPdfWithAutoTable; nombre: string }> {
  const [{ jsPDF }, { default: autoTable }, logo, logoClaro, cliente] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    cargarLogo(),
    cargarImagenRecortada(logoOscuroUrl),
    // Sin conexión o sin cliente, el PDF sale igual con el nombre guardado en el presupuesto.
    presupuesto.clienteId ? getCliente(presupuesto.clienteId).catch(() => null) : Promise.resolve(null),
  ])
  const doc = new jsPDF({ compress: true }) as JsPdfWithAutoTable
  const money = (value: number) => formatCurrency(value, presupuesto.moneda)
  const right = RIGHT
  const codigo = codigoPresupuesto(presupuesto.numero, presupuesto.revision)
  const nombreCliente = cliente?.nombre || presupuesto.clienteNombre || '—'

  // Portada.
  doc.setFillColor(...INK)
  doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, 'F')
  const cx = PAGE_WIDTH / 2
  if (logoClaro) {
    const w = 60
    doc.addImage(logoClaro.dataUrl, 'PNG', cx - w / 2, 105 - w / logoClaro.aspecto / 2, w, w / logoClaro.aspecto)
  } else {
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(26)
    doc.text(EMPRESA.nombre.toUpperCase(), cx, 105, { align: 'center' })
  }
  doc.setDrawColor(63, 63, 70)
  doc.setLineWidth(0.3)
  doc.line(50, 150, PAGE_WIDTH - 50, 150)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(161, 161, 170)
  doc.text('PRESUPUESTO', cx, 158, { align: 'center' })
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.setTextColor(255, 255, 255)
  doc.text(codigo, cx, 170, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text(nombreCliente, cx, 181, { align: 'center' })
  if (presupuesto.proyecto) {
    doc.setFontSize(9)
    doc.setTextColor(161, 161, 170)
    doc.text(doc.splitTextToSize(presupuesto.proyecto.toUpperCase(), 120), cx, 189, { align: 'center' })
  }
  doc.setFontSize(8)
  doc.text(formatDate(presupuesto.fecha) || '', cx, 255, { align: 'center' })

  // Hoja de presupuesto: encabezado y banda con el código.
  doc.addPage()
  let cursorY = dibujarEncabezado(doc, logo) + 6
  const bandaAlto = presupuesto.proyecto ? 24 : 16
  doc.setFillColor(...INK)
  doc.rect(MARGIN_X, cursorY, PAGE_WIDTH - MARGIN_X * 2, bandaAlto, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text(codigo, MARGIN_X + 5, cursorY + 10)
  doc.setFontSize(8)
  doc.text(estadoLabel(presupuesto.estado).toUpperCase(), right - 5, cursorY + 9, { align: 'right' })
  if (presupuesto.proyecto) {
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(161, 161, 170)
    doc.text(presupuesto.proyecto.toUpperCase(), MARGIN_X + 5, cursorY + 18)
  }
  cursorY += bandaAlto + 6

  // Datos del cliente, proyecto y presupuesto, en dos columnas.
  const izquierda: [string, string][] = [
    ['CLIENTE', [nombreCliente, cliente?.empresa].filter(Boolean).join('\n')],
    ['PROYECTO', presupuesto.proyecto],
    ['UBICACIÓN', presupuesto.ubicacion],
    ['MONEDA', presupuesto.moneda === 'USD' ? 'US$ Dólares estadounidenses (USD)' : '$ Pesos argentinos (ARS)'],
  ]
  const derecha: [string, string][] = [
    ['FECHA DE EMISIÓN', formatDate(presupuesto.fecha)],
    ['VÁLIDO HASTA', formatDate(presupuesto.validoHasta)],
    ['SUPERFICIE', presupuesto.superficie ? `${presupuesto.superficie.toLocaleString('es-AR')} m²` : ''],
    ['N° PRESUPUESTO', codigo],
  ]
  const izq = izquierda.filter(([, v]) => v)
  const der = derecha.filter(([, v]) => v)
  const filas = Array.from({ length: Math.max(izq.length, der.length) }, (_, i) => [
    izq[i]?.[0] ?? '',
    izq[i]?.[1] ?? '',
    der[i]?.[0] ?? '',
    der[i]?.[1] ?? '',
  ])
  autoTable(doc, {
    startY: cursorY,
    margin: { left: MARGIN_X, right: MARGIN_X },
    body: filas,
    theme: 'grid',
    styles: { fontSize: 9, textColor: INK, lineColor: [228, 228, 231], lineWidth: 0.2, cellPadding: 2.5 },
    columnStyles: {
      0: { cellWidth: 26, fontSize: 7, fontStyle: 'bold', textColor: MUTED },
      1: { cellWidth: 60 },
      2: { cellWidth: 26, fontSize: 7, fontStyle: 'bold', textColor: MUTED },
    },
    // Las celdas sin dato (columnas de distinto largo) quedan sin borde, no como cajas vacías.
    didParseCell: (data) => {
      if (data.section === 'body' && !data.cell.raw) data.cell.styles.lineWidth = 0
    },
  })
  cursorY = doc.lastAutoTable.finalY + 6

  if (presupuesto.descripcionTrabajo) {
    const lineas = doc.splitTextToSize(presupuesto.descripcionTrabajo, PAGE_WIDTH - MARGIN_X * 2 - 10)
    const alto = 12 + lineas.length * 4.5
    if (cursorY + alto > PAGE_HEIGHT - 22) {
      doc.addPage()
      cursorY = 20
    }
    doc.setFillColor(...SOFT)
    doc.rect(MARGIN_X, cursorY, PAGE_WIDTH - MARGIN_X * 2, alto, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    doc.setTextColor(...MUTED)
    doc.text('DESCRIPCIÓN DEL TRABAJO', MARGIN_X + 5, cursorY + 6)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...INK)
    doc.text(lineas, MARGIN_X + 5, cursorY + 11.5)
    cursorY += alto + 6
  }

  const plazo = textoPlazoEntrega(presupuesto)
  if (plazo) {
    const lineas = doc.splitTextToSize(`${plazo}.`, PAGE_WIDTH - MARGIN_X * 2 - 10)
    const alto = 12 + lineas.length * 4.5
    if (cursorY + alto > PAGE_HEIGHT - 22) {
      doc.addPage()
      cursorY = 20
    }
    doc.setFillColor(...SOFT)
    doc.rect(MARGIN_X, cursorY, PAGE_WIDTH - MARGIN_X * 2, alto, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    doc.setTextColor(...MUTED)
    doc.text('PLAZO DE ENTREGA', MARGIN_X + 5, cursorY + 6)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...INK)
    doc.text(lineas, MARGIN_X + 5, cursorY + 11.5)
    cursorY += alto + 6
  }

  // Ítems: una sola tabla, con una banda negra por sección.
  type Fila = string[] | { content: string; colSpan: number; styles: Record<string, unknown> }[]
  const body: Fila[] = []
  for (const seccion of presupuesto.secciones) {
    if (seccion.titulo) {
      body.push([
        {
          content: seccion.titulo.toUpperCase(),
          colSpan: 5,
          styles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
        },
      ])
    }
    for (const item of seccion.items) {
      body.push([
        item.descripcion || '—',
        String(item.cantidad),
        item.unidad,
        money(item.precioUnitario),
        money(item.cantidad * item.precioUnitario),
      ])
    }
  }
  autoTable(doc, {
    startY: cursorY,
    margin: { left: MARGIN_X, right: MARGIN_X, bottom: 22 },
    head: [['Descripción', 'Cant.', 'Unidad', 'P. unitario', 'Total']],
    body,
    foot: presupuesto.secciones.length > 1 ? [['', '', '', 'Subtotal', money(calcularTotalPresupuesto(presupuesto.secciones))]] : undefined,
    styles: { fontSize: 9, textColor: INK },
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontSize: 8 },
    footStyles: { fillColor: SOFT, textColor: INK },
    columnStyles: { 1: { cellWidth: 18 }, 2: { cellWidth: 20 }, 3: { cellWidth: 32 }, 4: { cellWidth: 34 } },
    didParseCell: alinearDerecha([1, 3, 4]),
  })
  cursorY = doc.lastAutoTable.finalY + 8

  // Total destacado.
  if (cursorY > PAGE_HEIGHT - 40) {
    doc.addPage()
    cursorY = 20
  }
  const total = calcularTotalPresupuesto(presupuesto.secciones)
  doc.setFillColor(...INK)
  doc.rect(right - 80, cursorY - 6, 80, 10, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('TOTAL', right - 76, cursorY + 0.5)
  doc.text(money(total), right - 4, cursorY + 0.5, { align: 'right' })
  doc.setTextColor(...INK)
  doc.setFont('helvetica', 'normal')
  cursorY += 14

  // Forma de pago y cláusula de moneda/actualización.
  doc.setFontSize(9)
  const condiciones = doc.splitTextToSize(textoActualizacion(presupuesto), PAGE_WIDTH - MARGIN_X * 2)
  if (cursorY + 20 + presupuesto.etapasPago.length * 7 > PAGE_HEIGHT - 22) {
    doc.addPage()
    cursorY = 20
  }
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Forma de pago', MARGIN_X, cursorY)
  doc.setFont('helvetica', 'normal')
  cursorY += 4
  if (presupuesto.etapasPago.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: MARGIN_X, right: MARGIN_X, bottom: 22 },
      head: [['Etapa', '%', 'Monto']],
      body: presupuesto.etapasPago.map((etapa) => [
        etapa.descripcion || '—',
        formatPorcentaje(etapa.porcentaje),
        money(montoEtapa(total, etapa)),
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: INK },
      columnStyles: { 1: { cellWidth: 25 }, 2: { cellWidth: 45 } },
      didParseCell: alinearDerecha([1, 2]),
    })
    cursorY = doc.lastAutoTable.finalY + 6
  } else {
    cursorY += 2
  }
  if (cursorY + condiciones.length * 4.5 > PAGE_HEIGHT - 22) {
    doc.addPage()
    cursorY = 20
  }
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  doc.text(condiciones, MARGIN_X, cursorY)
  doc.setTextColor(...INK)
  cursorY += condiciones.length * 4.5 + 6

  if (presupuesto.validoHasta && presupuesto.fecha) {
    const dias = Math.round((Date.parse(presupuesto.validoHasta) - Date.parse(presupuesto.fecha)) / 86_400_000)
    if (dias > 0) {
      doc.setFontSize(9)
      doc.text(`Validez del presupuesto: ${dias} días desde la fecha de emisión.`, MARGIN_X, cursorY - 2)
      cursorY += 4
    }
  }

  if (presupuesto.observaciones?.length) {
    const ancho = PAGE_WIDTH - MARGIN_X * 2 - 6
    const bloques = presupuesto.observaciones.map((o) => doc.splitTextToSize(o, ancho) as string[])
    const alto = 8 + bloques.reduce((sum, b) => sum + b.length * 4.5 + 1.5, 0)
    if (cursorY + alto > PAGE_HEIGHT - 22) {
      doc.addPage()
      cursorY = 20
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('Observaciones', MARGIN_X, cursorY)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    cursorY += 6
    for (const lineas of bloques) {
      if (cursorY + lineas.length * 4.5 > PAGE_HEIGHT - 22) {
        doc.addPage()
        cursorY = 20
      }
      doc.text('•', MARGIN_X + 1, cursorY)
      doc.text(lineas, MARGIN_X + 6, cursorY)
      cursorY += lineas.length * 4.5 + 1.5
    }
    cursorY += 4
  }

  if (presupuesto.notas) {
    const lines = doc.splitTextToSize(presupuesto.notas, PAGE_WIDTH - MARGIN_X * 2)
    if (cursorY + 6 + lines.length * 4.5 > PAGE_HEIGHT - 22) {
      doc.addPage()
      cursorY = 20
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.text('Notas', MARGIN_X, cursorY)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    cursorY += 5
    doc.text(lines, MARGIN_X, cursorY)
  }

  dibujarPie(doc, 2)

  return { doc, nombre: `${codigo}.pdf` }
}

export async function generarPresupuestoPdf(presupuesto: PresupuestoVersion): Promise<void> {
  const { doc, nombre } = await construirPdf(presupuesto)
  doc.save(nombre)
}

/**
 * Abre el menú de compartir del dispositivo (WhatsApp, mail, etc.) con el PDF adjunto.
 * Donde el navegador no puede compartir archivos (p. ej. la PC), lo descarga.
 * Devuelve true si se compartió, false si se descargó o se canceló.
 */
export async function compartirPresupuestoPdf(presupuesto: PresupuestoVersion): Promise<boolean> {
  const { doc, nombre } = await construirPdf(presupuesto)
  const archivo = new File([doc.output('blob')], nombre, { type: 'application/pdf' })
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: nombre.replace('.pdf', '') })
      return true
    } catch (e) {
      // El usuario cerró el menú de compartir: no es un error ni hace falta descargar.
      if (e instanceof DOMException && e.name === 'AbortError') return false
    }
  }
  doc.save(nombre)
  return false
}
