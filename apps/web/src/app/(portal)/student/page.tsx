import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { formatIDR } from '@sekolahq/utils'

export default async function StudentDashboardPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; name?: string | null; schoolId?: string }
  if (!user.schoolId || !user.id) redirect('/login')

  const student = await db.student.findFirst({
    where: { userId: user.id, schoolId: user.schoolId, isActive: true },
    include: { class: { select: { name: true } } },
  })

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)

  const [attendanceThisMonth, todayRecord, pendingInvoices] = student
    ? await Promise.all([
        db.attendanceRecord.findMany({
          where: {
            studentId: student.id,
            date: { gte: startOfMonth, lte: now },
          },
          select: { status: true },
        }),
        db.attendanceRecord.findFirst({
          where: { studentId: student.id, date: today },
          select: { status: true },
        }),
        db.invoice.findMany({
          where: { studentId: student.id, status: { in: ['PENDING', 'OVERDUE', 'PARTIAL'] } },
          select: { amount: true, paidAmount: true, status: true, title: true },
          orderBy: { dueDate: 'asc' },
          take: 3,
        }),
      ])
    : [[], null, []]

  const counts = {
    HADIR: attendanceThisMonth.filter((a) => a.status === 'HADIR').length,
    SAKIT: attendanceThisMonth.filter((a) => a.status === 'SAKIT').length,
    IZIN: attendanceThisMonth.filter((a) => a.status === 'IZIN').length,
    ALPHA: attendanceThisMonth.filter((a) => a.status === 'ALPHA').length,
  }

  const totalOutstanding = pendingInvoices.reduce(
    (sum, inv) => sum + (inv.amount - inv.paidAmount),
    0
  )

  const STATUS_COLOR: Record<string, string> = {
    HADIR: 'bg-green-100 text-green-700',
    SAKIT: 'bg-blue-100 text-blue-700',
    IZIN: 'bg-yellow-100 text-yellow-700',
    ALPHA: 'bg-red-100 text-red-700',
  }
  const STATUS_LABEL: Record<string, string> = {
    HADIR: 'Hadir', SAKIT: 'Sakit', IZIN: 'Izin', ALPHA: 'Alpha',
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Halo, {user.name ?? 'Siswa'}</h1>
          {student && (
            <p className="text-muted-foreground text-sm mt-0.5">
              {student.class.name} · {student.nis}
            </p>
          )}
        </div>
        {todayRecord && (
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_COLOR[todayRecord.status] ?? 'bg-gray-100 text-gray-600'}`}>
            {STATUS_LABEL[todayRecord.status] ?? todayRecord.status}
          </span>
        )}
      </div>

      {/* Attendance this month */}
      {student && (
        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
            Kehadiran Bulan Ini
          </h2>
          <div className="grid grid-cols-4 gap-2">
            {(['HADIR', 'SAKIT', 'IZIN', 'ALPHA'] as const).map((s) => (
              <div key={s} className={`rounded-xl p-3 text-center ${STATUS_COLOR[s]}`}>
                <p className="text-xl font-bold">{counts[s]}</p>
                <p className="text-xs mt-0.5">{STATUS_LABEL[s]}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Pending invoices */}
      {pendingInvoices.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              Tagihan Belum Lunas
            </h2>
            <Link href="/parent/finance" className="text-xs text-primary hover:underline">
              Lihat semua
            </Link>
          </div>
          <div className="rounded-xl border bg-white p-4 space-y-2">
            {pendingInvoices.map((inv, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span>{inv.title}</span>
                <span className="font-medium text-red-600">
                  {formatIDR(inv.amount - inv.paidAmount)}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t flex items-center justify-between text-sm font-semibold">
              <span>Total</span>
              <span className="text-red-600">{formatIDR(totalOutstanding)}</span>
            </div>
          </div>
        </section>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/student/announcements" className="flex flex-col gap-1 rounded-xl border bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
          <span className="font-medium text-sm">Pengumuman</span>
          <span className="text-xs text-muted-foreground">Info terbaru sekolah</span>
        </Link>
      </div>
    </div>
  )
}
