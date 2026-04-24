import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { formatIDR } from '@sekolahq/utils'
import { MarkPaidForm } from '@/components/finance/MarkPaidForm'

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  PENDING:   { label: 'Belum Bayar', cls: 'bg-yellow-100 text-yellow-700' },
  PARTIAL:   { label: 'Sebagian',    cls: 'bg-blue-100 text-blue-700' },
  PAID:      { label: 'Lunas',       cls: 'bg-green-100 text-green-700' },
  OVERDUE:   { label: 'Terlambat',   cls: 'bg-red-100 text-red-700' },
  CANCELLED: { label: 'Dibatalkan',  cls: 'bg-gray-100 text-gray-500' },
}

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ invoiceId: string }>
}): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const { invoiceId } = await params

  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId, schoolId: user.schoolId },
    include: {
      student: { select: { name: true, nis: true, class: { select: { name: true } } } },
      payments: {
        where: { status: 'PAID' },
        orderBy: { paidAt: 'desc' },
      },
    },
  })

  if (!invoice) redirect('/admin/finance')

  const style = STATUS_STYLE[invoice.status] ?? STATUS_STYLE['PENDING']!
  const remaining = invoice.amount - invoice.paidAmount

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-lg">
      <div>
        <Link href="/admin/finance" className="text-sm text-muted-foreground hover:text-foreground">
          ← Keuangan
        </Link>
        <h1 className="text-xl font-semibold mt-2">{invoice.title}</h1>
        <p className="text-sm text-muted-foreground">
          {invoice.student.name} · {invoice.student.nis} · Kelas {invoice.student.class.name}
        </p>
      </div>

      {/* Invoice summary */}
      <div className="rounded-xl border bg-white p-4 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total Tagihan</span>
          <span className="font-semibold">{formatIDR(invoice.amount)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Sudah Dibayar</span>
          <span className="font-semibold text-green-600">{formatIDR(invoice.paidAmount)}</span>
        </div>
        <div className="flex justify-between text-sm border-t pt-3">
          <span className="text-muted-foreground">Sisa</span>
          <span className="font-bold text-base">{formatIDR(remaining)}</span>
        </div>
        <div className="flex justify-between text-sm items-center">
          <span className="text-muted-foreground">Status</span>
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${style.cls}`}>
            {style.label}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Jatuh Tempo</span>
          <span>{invoice.dueDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Payment history */}
      {invoice.payments.length > 0 && (
        <div className="rounded-xl border bg-white overflow-hidden">
          <p className="px-4 py-3 font-medium text-sm border-b">Riwayat Pembayaran</p>
          <div className="divide-y">
            {invoice.payments.map((p) => (
              <div key={p.id} className="px-4 py-3 flex justify-between text-sm">
                <div>
                  <p className="font-medium">{formatIDR(p.amount)}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.method} · {p.paidAt ? new Date(p.paidAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mark paid form */}
      {invoice.status !== 'PAID' && invoice.status !== 'CANCELLED' && (
        <div className="rounded-xl border bg-white p-4">
          <p className="font-medium text-sm mb-4">Tandai Pembayaran Manual</p>
          <MarkPaidForm invoiceId={invoice.id} remaining={remaining} />
        </div>
      )}
    </div>
  )
}
