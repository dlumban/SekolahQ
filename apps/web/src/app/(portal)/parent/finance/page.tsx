import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { formatIDR } from '@sekolahq/utils'

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  PENDING:   { label: 'Belum Bayar', cls: 'bg-yellow-100 text-yellow-700' },
  PARTIAL:   { label: 'Sebagian',    cls: 'bg-blue-100 text-blue-700' },
  PAID:      { label: 'Lunas',       cls: 'bg-green-100 text-green-700' },
  OVERDUE:   { label: 'Terlambat',   cls: 'bg-red-100 text-red-700' },
  CANCELLED: { label: 'Dibatalkan',  cls: 'bg-gray-100 text-gray-500' },
}

export default async function ParentFinancePage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; schoolId?: string }
  if (!user.id || !user.schoolId) redirect('/login')

  const children = await db.student.findMany({
    where: { parentUserId: user.id, schoolId: user.schoolId, isActive: true },
    include: {
      class: { select: { name: true } },
      invoices: {
        orderBy: { dueDate: 'desc' },
        take: 12,
      },
    },
    orderBy: { name: 'asc' },
  })

  if (children.length === 0) {
    return (
      <div className="p-4 md:p-6">
        <h1 className="text-xl font-semibold">Pembayaran SPP</h1>
        <div className="mt-6 rounded-xl border bg-white p-8 text-center">
          <p className="text-muted-foreground text-sm">Data siswa belum terhubung ke akun ini.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <h1 className="text-xl font-semibold">Pembayaran SPP</h1>

      {children.map((child: {
        id: string
        name: string
        nis: string
        class: { name: string }
        invoices: {
          id: string
          title: string
          amount: number
          paidAmount: number
          status: string
          dueDate: Date
          month: number | null
        }[]
      }) => {
        const unpaid = child.invoices.filter((inv) => inv.status !== 'PAID' && inv.status !== 'CANCELLED')
        const totalOutstanding = unpaid.reduce((sum, inv) => sum + (inv.amount - inv.paidAmount), 0)

        return (
          <section key={child.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{child.name}</p>
                <p className="text-xs text-muted-foreground">Kelas {child.class.name} · NIS {child.nis}</p>
              </div>
              {totalOutstanding > 0 && (
                <p className="text-sm font-semibold text-red-600">{formatIDR(totalOutstanding)}</p>
              )}
            </div>

            {child.invoices.length === 0 ? (
              <div className="rounded-xl border bg-white p-5 text-center text-sm text-muted-foreground">
                Belum ada tagihan
              </div>
            ) : (
              <div className="space-y-2">
                {child.invoices.map((inv) => {
                  const style = STATUS_STYLE[inv.status] ?? STATUS_STYLE['PENDING']!
                  const remaining = inv.amount - inv.paidAmount
                  const isPaid = inv.status === 'PAID' || inv.status === 'CANCELLED'
                  const isOverdue = inv.status === 'OVERDUE' || (inv.status === 'PENDING' && new Date(inv.dueDate) < new Date())

                  return (
                    <div
                      key={inv.id}
                      className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{inv.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatIDR(inv.amount)}
                          {inv.status === 'PARTIAL' && ` · sisa ${formatIDR(remaining)}`}
                          {isOverdue && ` · jatuh tempo ${new Date(inv.dueDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${style.cls}`}>
                          {style.label}
                        </span>
                        {!isPaid && (
                          <Link
                            href={`/parent/finance/${inv.id}/pay`}
                            className="text-xs font-semibold text-white bg-primary px-3 py-1.5 rounded-lg hover:bg-primary/90 transition-colors"
                          >
                            Bayar
                          </Link>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
