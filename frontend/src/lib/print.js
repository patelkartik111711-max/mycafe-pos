import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { format } from 'date-fns'

export function downloadPDFReport({ orders, stats, cafeName, period }) {
  const doc = new jsPDF()
  const now = format(new Date(), 'dd MMM yyyy, HH:mm')

  // Header
  doc.setFillColor(240, 125, 0)
  doc.rect(0, 0, 210, 32, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('MyCafe POS — Report', 14, 14)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`${cafeName || 'All Cafés'} · ${period || 'All Time'} · Generated: ${now}`, 14, 24)

  // Stats
  doc.setTextColor(30, 30, 30)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('Summary', 14, 44)

  const statsData = [
    ['Orders Served', String(stats?.ordersServed || orders.length)],
    ['Total Revenue', `₹${(stats?.revenue || orders.reduce((s, o) => s + o.total, 0)).toFixed(2)}`],
    ['Avg Order Value', `₹${stats?.avgOrder || '0.00'}`],
    ['Cash', `₹${(stats?.breakdown?.cash || 0).toFixed(2)}`],
    ['Online', `₹${(stats?.breakdown?.online || 0).toFixed(2)}`],
    ['Split', `₹${(stats?.breakdown?.split || 0).toFixed(2)}`],
  ]

  autoTable(doc, {
    startY: 48,
    head: [],
    body: statsData,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60 }, 1: { halign: 'right' } },
    margin: { left: 14, right: 14 },
  })

  // Orders table
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Order Details', 14, doc.lastAutoTable.finalY + 12)

  const rows = orders.map(o => [
    o.orderId,
    format(new Date(o.createdAt), 'dd/MM/yy HH:mm'),
    o.items.map(i => `${i.name} ×${i.quantity}`).join(', '),
    o.paymentMode.charAt(0).toUpperCase() + o.paymentMode.slice(1),
    `₹${o.total.toFixed(2)}`,
  ])

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 16,
    head: [['Order ID', 'Date/Time', 'Items', 'Payment', 'Total']],
    body: rows,
    theme: 'striped',
    headStyles: { fillColor: [240, 125, 0], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 8.5, cellPadding: 3 },
    columnStyles: { 2: { cellWidth: 70 } },
    margin: { left: 14, right: 14 },
  })

  // Footer
  const pageCount = doc.internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`MyCafe POS · Page ${i} of ${pageCount}`, 105, 290, { align: 'center' })
  }

  doc.save(`MyCafePOS-Report-${Date.now()}.pdf`)
}

export function printReceipt({ order, printerConfig = {} }) {
  const { paperSize = '80mm', copyMode = 'both' } = printerConfig
  const width = paperSize === 'A4' ? '210mm' : paperSize === '58mm' ? '58mm' : '80mm'

  const makeSlip = (type) => `
    <div style="font-family:monospace;width:${width};margin:0 auto;padding:8px;font-size:12px;">
      <div style="text-align:center;margin-bottom:8px;">
        <div style="font-size:16px;font-weight:bold;">☕ MyCafe POS</div>
        <div>${order.cafeName || ''}</div>
        <div style="font-size:10px;color:#888">${new Date(order.createdAt).toLocaleString()}</div>
      </div>
      <div style="border-top:1px dashed #ccc;margin:6px 0"></div>
      <div style="font-weight:bold;font-size:11px;">ORDER: ${order.orderId}</div>
      <div style="border-top:1px dashed #ccc;margin:6px 0"></div>
      ${order.items.map(i => `
        <div style="display:flex;justify-content:space-between;">
          <span>${i.emoji || ''} ${i.name} × ${i.quantity}</span>
          <span>₹${(i.price * i.quantity).toFixed(2)}</span>
        </div>`).join('')}
      <div style="border-top:1px dashed #ccc;margin:6px 0"></div>
      <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>₹${order.subtotal.toFixed(2)}</span></div>
      <div style="display:flex;justify-content:space-between;"><span>GST (${order.gstRate}%)</span><span>₹${order.gstAmount.toFixed(2)}</span></div>
      <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:14px;margin-top:4px;">
        <span>TOTAL</span><span>₹${order.total.toFixed(2)}</span>
      </div>
      <div style="border-top:1px dashed #ccc;margin:6px 0"></div>
      <div>Payment: <b>${order.paymentMode.toUpperCase()}</b>${order.onlineMethod ? ` (${order.onlineMethod.toUpperCase()})` : ''}</div>
      ${order.paymentMode === 'cash' ? `<div>Cash: ₹${order.cashGiven} | Change: ₹${order.changeReturned}</div>` : ''}
      ${type === 'owner' ? `<div style="margin-top:6px;font-size:10px;color:#888;">— OWNER COPY —</div>` : ''}
      <div style="text-align:center;margin-top:10px;font-size:10px;">Thank you! Visit again ☕</div>
    </div>`

  const win = window.open('', '_blank', 'width=400,height=600')
  let html = '<html><body style="margin:0;">'
  if (copyMode !== 'owner-only') html += makeSlip('customer')
  if (copyMode === 'both') html += `<div style="border-top:2px dashed #000;margin:12px 0"></div>`
  if (copyMode !== 'customer-only') html += makeSlip('owner')
  html += '</body></html>'
  win.document.write(html)
  win.document.close()
  win.onload = () => { win.print(); win.close() }
}
