import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { AttendanceCalendar } from '@/components/attendance/AttendanceCalendar'

export default async function ParentAttendancePage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; schoolId?: string }
  if (!user.id || !user.schoolId) redirect('/login')

  // Find children of this parent
  const children = await db.student.findMany({
    where: { parentUserId: user.id, schoolId: user.schoolId, isActive: true },
    include: { class: { select: { name: true } } },
    orderBy: { name: 'asc' },
  })

  if (children.length === 0) {
    return (
      <div className="p-4 md:p-6">
        <h1 className="text-xl font-semibold">Absensi Anak</h1>
        <div className="mt-6 rounded-xl border bg-white p-8 text-center">
          <p className="text-muted-foreground text-sm">Data siswa belum terhubung ke akun ini.</p>
        </div>
      </div>
    )
  }

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  // Load current month attendance for all children
  const startDate = new Date(year, month - 1, 1)
  const endDate = new Date(year, month, 0)

  const records = await db.attendanceRecord.findMany({
    where: {
      schoolId: user.schoolId,
      studentId: { in: children.map((c: { id: string }) => c.id) },
      date: { gte: startDate, lte: endDate },
    },
    select: {
      studentId: true,
      date: true,
      status: true,
    },
  })

  const recordsByStudent: Record<string, { date: string; status: string }[]> = {}
  for (const r of records as { studentId: string; date: Date; status: string }[]) {
    const key = r.studentId
    if (!recordsByStudent[key]) recordsByStudent[key] = []
    recordsByStudent[key]!.push({
      date: r.date.toISOString().split('T')[0]!,
      status: r.status,
    })
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Absensi Anak</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Rekap kehadiran bulan ini</p>
      </div>

      <div className="space-y-6">
        {children.map((child: { id: string; name: string; class: { name: string } }) => (
          <AttendanceCalendar
            key={child.id}
            studentName={child.name}
            className={child.class.name}
            month={month}
            year={year}
            records={recordsByStudent[child.id] ?? []}
          />
        ))}
      </div>
    </div>
  )
}
