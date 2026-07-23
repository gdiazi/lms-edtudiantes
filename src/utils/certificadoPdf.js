import { jsPDF } from 'jspdf'

/**
 * Genera y descarga el certificado en PDF (A4 horizontal).
 */
export function descargarCertificado({ estudiante, curso, codigo, fecha }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const W = 297, H = 210

  // Fondo y marco
  doc.setFillColor(250, 248, 244)
  doc.rect(0, 0, W, H, 'F')
  doc.setDrawColor(41, 54, 51)
  doc.setLineWidth(1.2)
  doc.rect(10, 10, W - 20, H - 20)
  doc.setDrawColor(217, 154, 43)
  doc.setLineWidth(0.4)
  doc.rect(13, 13, W - 26, H - 26)

  // Encabezado
  doc.setTextColor(41, 54, 51)
  doc.setFont('times', 'bold')
  doc.setFontSize(30)
  doc.text('CERTIFICADO DE FINALIZACIÓN', W / 2, 50, { align: 'center' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.setTextColor(82, 118, 108)
  doc.text('Academia LMS certifica que', W / 2, 72, { align: 'center' })

  // Nombre
  doc.setFont('times', 'bolditalic')
  doc.setFontSize(32)
  doc.setTextColor(41, 54, 51)
  doc.text(estudiante, W / 2, 92, { align: 'center' })
  const nw = doc.getTextWidth(estudiante)
  doc.setDrawColor(217, 154, 43)
  doc.setLineWidth(0.6)
  doc.line(W / 2 - nw / 2 - 6, 97, W / 2 + nw / 2 + 6, 97)

  // Curso
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(12)
  doc.setTextColor(82, 118, 108)
  doc.text('completó satisfactoriamente el curso', W / 2, 112, { align: 'center' })

  doc.setFont('times', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(41, 54, 51)
  doc.text(doc.splitTextToSize(curso, 220), W / 2, 126, { align: 'center' })

  // Pie: fecha y código de verificación
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(82, 118, 108)
  const f = new Date(fecha).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })
  doc.text(`Emitido el ${f}`, 30, 180)
  doc.text(`Código de verificación: ${codigo}`, W - 30, 180, { align: 'right' })

  doc.save(`certificado-${codigo}.pdf`)
}
