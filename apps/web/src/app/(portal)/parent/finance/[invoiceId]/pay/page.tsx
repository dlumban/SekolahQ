import { auth } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { db } from '@/server/db'
import { formatIDR } from '@sekolahq/utils'
import { PaymentMethodPicker } from '@/components/finance/PaymentMethodPicker'

interface Props {
  params: Promise<{ invoiceId: string }>
}

export default async function PayInvoicePage({ params }: Props): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; schoolId?: string }
  if (!user.id || !user.schoolId) redirect('/login')

  const { invoiceId } = await params

  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId, schoolId: user.schoolId },
    include: {
      student: {
        select: {
          name: true,
          nis: true,
          parentUserId: true,
          class: { select: { name: true } },
        },
      },
    },
  })

  if (!invoice) notFound()
  // Security: only the parent of this student can pay
  if (invoice.student.parentUserId !== user.id) notFound()
  if (invoice.status === 'PAID' || invoice.status === 'CANCELLED') redirect('/parent/finance')

  const remaining = invoice.amount - invoice.paidAmount

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-lg mx-auto">
      {/* Invoice summary card */}
      <div className="rounded-xl border bg-white p-5 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-semibold">{invoice.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {invoice.student.name} · Kelas {invoice.student.class.name}
            </p>
          </div>
          <div className="text-right">
            <p className="font-bold text-lg">{formatIDR(remaining)}</p>
            {invoice.status === 'PARTIAL' && (
              <p className="text-xs text-muted-foreground">dari {formatIDR(invoice.amount)}</p>
            )}
          </div>
        </div>
        <div className="border-t pt-3 text-xs text-muted-foreground">
          Jatuh tempo:{' '}
          <span className="font-medium text-foreground">
            {new Date(invoice.dueDate).toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </span>
        </div>
      </div>

      <PaymentMethodPicker invoiceId={invoice.id} amount={remaining} />
    </div>
  )
}
