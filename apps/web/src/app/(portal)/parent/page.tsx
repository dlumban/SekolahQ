import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { formatIDR } from '@sekolahq/utils'

export default async function ParentDashboardPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; name?: string | null; schoolId?: string }
  if (!user.schoolId || !user.id) redirect('/login')

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const children = await db.student.findMany({
    where: { schoolId: user.schoolId, parentUserId: user.id, isActive: true },
    include: {
      class: { select: { name: true } },
      attendanceRecords: {
        where: { date: today },
        select: { status: true },
      },
      invoices: {
        where: { status: { in: ['PENDING', 'OVERDUE', 'PARTIAL'] } },
        select: { amount: true, paidAmount: true, status: true },
      },
    },
  })

  const STATUS_COLOR: Record<string, string> = {
    HADIR: 'bg-green-100 text-green-700',
    SAKIT: 'bg-blue-100 text-blue-700',
    IZIN: 'bg-yellow-100 text-yellow-700',
    ALPHA: 'bg-red-100 text-red-700',
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Selamat datang</h1>
        <p className="text-muted-foreground text-sm mt-1">{user.name ?? 'Orang Tua'}</p>
      </div>

      {/* Children cards */}
      {children.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Anak Saya</h2>
          {children.map((child) => {
            const todayStatus = child.attendanceRecords[0]?.status
            const totalOutstanding = child.invoices.reduce(
              (sum, inv) => sum + (inv.amount - inv.paidAmount),
              0
            )
            return (
              <div key={child.id} className="rounded-xl border bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{child.name}</p>
                    <p className="text-xs text-muted-foreground">{child.class.name} · {child.nis}</p>
                  </div>
                  {todayStatus ? (
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_COLOR[todayStatus] ?? 'bg-gray-100 text-gray-600'}`}>
                      {todayStatus === 'HADIR' ? 'Hadir' : todayStatus === 'SAKIT' ? 'Sakit' : todayStatus === 'IZIN' ? 'Izin' : 'Alpha'}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                      Belum absen
                    </span>
                  )}
                </div>

                <div className="flex gap-3">
                  <Link
                    href="/parent/attendance"
                    className="flex-1 text-center text-xs font-medium bg-muted rounded-lg py-2 hover:bg-muted/80 transition-colors"
                  >
                    Absensi
                  </Link>
                  <Link
                    href="/parent/finance"
                    className={`flex-1 text-center text-xs font-medium rounded-lg py-2 transition-colors ${
                      totalOutstanding > 0
                        ? 'bg-red-50 text-red-600 hover:bg-red-100'
                        : 'bg-muted hover:bg-muted/80'
                    }`}
                  >
                    {totalOutstanding > 0 ? `Tunggakan ${formatIDR(totalOutstanding)}` : 'Tagihan'}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="rounded-xl border bg-white p-6 text-center text-muted-foreground text-sm">
          Belum ada data anak yang terhubung ke akun ini.
        </div>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/parent/attendance" className="flex flex-col gap-1 rounded-xl border bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
          <span className="font-medium text-sm">Absensi</span>
          <span className="text-xs text-muted-foreground">Rekap kehadiran anak</span>
        </Link>
        <Link href="/parent/finance" className="flex flex-col gap-1 rounded-xl border bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
          <span className="font-medium text-sm">Tagihan SPP</span>
          <span className="text-xs text-muted-foreground">Bayar dan cek riwayat</span>
        </Link>
        <Link href="/parent/announcements" className="flex flex-col gap-1 rounded-xl border bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
          <span className="font-medium text-sm">Pengumuman</span>
          <span className="text-xs text-muted-foreground">Info terbaru sekolah</span>
        </Link>
      </div>
    </div>
  )
}
