import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { AttendanceCalendar } from '@/components/attendance/AttendanceCalendar'

export default async function StudentAttendancePage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; schoolId?: string }
  if (!user.id || !user.schoolId) redirect('/login')

  const student = await db.student.findFirst({
    where: { userId: user.id, schoolId: user.schoolId, isActive: true },
    include: { class: { select: { name: true } } },
  })

  if (!student) {
    return (
      <div className="p-4 md:p-6">
        <h1 className="text-xl font-semibold">Absensi Saya</h1>
        <div className="mt-6 rounded-xl border bg-white p-8 text-center">
          <p className="text-muted-foreground text-sm">Data siswa belum terhubung ke akun ini.</p>
        </div>
      </div>
    )
  }

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  const records = await db.attendanceRecord.findMany({
    where: {
      schoolId: user.schoolId,
      studentId: student.id,
      date: { gte: new Date(year, month - 1, 1), lte: new Date(year, month, 0) },
    },
    select: { date: true, status: true },
  })

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Absensi Saya</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Rekap kehadiran bulan ini</p>
      </div>

      <AttendanceCalendar
        studentName={student.name}
        className={student.class.name}
        month={month}
        year={year}
        records={records.map((r) => ({
          date: r.date.toISOString().split('T')[0]!,
          status: r.status,
        }))}
      />
    </div>
  )
}
