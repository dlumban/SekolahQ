import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { formatIDR } from '@sekolahq/utils'
import { InvoiceTable } from '@/components/finance/InvoiceTable'

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  PENDING:   { label: 'Belum Bayar', cls: 'bg-yellow-100 text-yellow-700' },
  PARTIAL:   { label: 'Sebagian',    cls: 'bg-blue-100 text-blue-700' },
  PAID:      { label: 'Lunas',       cls: 'bg-green-100 text-green-700' },
  OVERDUE:   { label: 'Terlambat',   cls: 'bg-red-100 text-red-700' },
  CANCELLED: { label: 'Dibatalkan',  cls: 'bg-gray-100 text-gray-500' },
}

export default async function AdminFinancePage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const schoolId = user.schoolId

  const [totalAgg, collectedAgg, overdueCount, pendingCount, recentInvoices] = await Promise.all([
    db.invoice.aggregate({ where: { schoolId }, _sum: { amount: true } }),
    db.invoice.aggregate({ where: { schoolId, status: 'PAID' }, _sum: { paidAmount: true } }),
    db.invoice.count({ where: { schoolId, status: 'OVERDUE' } }),
    db.invoice.count({ where: { schoolId, status: 'PENDING' } }),
    db.invoice.findMany({
      where: { schoolId },
      include: {
        student: { select: { name: true, nis: true, class: { select: { name: true } } } },
      },
      orderBy: { dueDate: 'asc' },
      take: 20,
    }),
  ])

  const totalInvoiced   = totalAgg._sum.amount ?? 0
  const totalCollected  = collectedAgg._sum.paidAmount ?? 0
  const totalOutstanding = totalInvoiced - totalCollected
  const collectionRate  = totalInvoiced > 0 ? (totalCollected / totalInvoiced) * 100 : 0

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Keuangan</h1>
        <Link
          href="/admin/finance/create"
          className="text-sm font-medium bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          + Buat Tagihan
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard label="Total Tagihan" value={formatIDR(totalInvoiced)} />
        <KpiCard label="Terkumpul" value={formatIDR(totalCollected)} highlight />
        <KpiCard label="Belum Bayar" value={formatIDR(totalOutstanding)} warn={totalOutstanding > 0} />
        <KpiCard
          label="Tingkat Koleksi"
          value={`${collectionRate.toFixed(1)}%`}
          sub={`${overdueCount} terlambat · ${pendingCount} pending`}
        />
      </div>

      {/* Collection rate bar */}
      <div className="rounded-xl border bg-white p-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="font-medium">Progres Koleksi</span>
          <span className="text-muted-foreground">{collectionRate.toFixed(1)}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${Math.min(collectionRate, 100)}%` }}
          />
        </div>
      </div>

      {/* Invoice list */}
      <InvoiceTable
        detailBasePath="/admin/finance"
        invoices={recentInvoices.map((inv: {
        id: string
        title: string
        amount: number
        paidAmount: number
        status: string
        dueDate: Date
        student: { name: string; nis: string; class: { name: string } }
      }) => ({
          id: inv.id,
          title: inv.title,
          amount: inv.amount,
          paidAmount: inv.paidAmount,
          status: inv.status,
          dueDate: inv.dueDate.toISOString(),
          studentName: inv.student.name,
          studentNis: inv.student.nis,
          className: inv.student.class.name,
        }))}
        statusStyle={STATUS_STYLE}
      />
    </div>
  )
}

function KpiCard({
  label, value, sub, highlight, warn,
}: {
  label: string
  value: string
  sub?: string
  highlight?: boolean
  warn?: boolean
}): React.JSX.Element {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? 'bg-primary text-white' : 'bg-white'}`}>
      <p className={`text-xs font-medium mb-1 ${highlight ? 'text-white/70' : 'text-muted-foreground'}`}>
        {label}
      </p>
      <p className={`text-lg font-bold ${warn ? 'text-red-600' : ''}`}>{value}</p>
      {sub && <p className={`text-xs mt-1 ${highlight ? 'text-white/60' : 'text-muted-foreground'}`}>{sub}</p>}
    </div>
  )
}
