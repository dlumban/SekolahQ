import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'

export default async function TeacherDashboardPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; name?: string | null; role?: string; schoolId?: string }
  if (!user.schoolId || !user.id) redirect('/login')

  const roleLabel =
    user.role === 'WALI_KELAS' ? 'Wali Kelas' : user.role === 'GURU_BK' ? 'Guru BK' : 'Guru'

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const teacher = await db.teacher.findFirst({
    where: { userId: user.id, schoolId: user.schoolId },
  })

  const activeYear = await db.academicYear.findFirst({
    where: { schoolId: user.schoolId, isActive: true },
  })

  const classes = activeYear
    ? await db.schoolClass.findMany({
        where: { schoolId: user.schoolId, academicYearId: activeYear.id },
        include: {
          _count: { select: { students: { where: { isActive: true } } } },
          attendanceRecords: {
            where: { date: today },
            select: { id: true },
          },
        },
        orderBy: [{ grade: 'asc' }, { name: 'asc' }],
      })
    : []

  const totalStudents = classes.reduce((sum, c) => sum + c._count.students, 0)
  const totalAbsent = classes.reduce((sum, c) => sum + c.attendanceRecords.length, 0)

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Selamat datang, {roleLabel}</h1>
        <p className="text-muted-foreground text-sm mt-1">{user.name ?? ''}</p>
      </div>

      {/* Today stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-2xl font-bold">{totalStudents}</p>
          <p className="text-xs text-muted-foreground mt-1">Total Siswa</p>
        </div>
        <div className={`rounded-xl border p-4 ${totalAbsent > 0 ? 'bg-primary text-white' : 'bg-white'}`}>
          <p className="text-2xl font-bold">{totalAbsent}</p>
          <p className={`text-xs mt-1 ${totalAbsent > 0 ? 'text-white/70' : 'text-muted-foreground'}`}>
            Absen Hari Ini
          </p>
        </div>
      </div>

      {/* Classes */}
      {classes.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
            Kelas
          </h2>
          <div className="space-y-2">
            {classes.map((c) => {
              const recorded = c.attendanceRecords.length
              const total = c._count.students
              const done = total > 0 && recorded >= total
              return (
                <div key={c.id} className="rounded-xl border bg-white p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{total} siswa</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {done ? (
                      <span className="text-xs font-medium bg-green-100 text-green-700 px-2.5 py-1 rounded-full">
                        Selesai
                      </span>
                    ) : recorded > 0 ? (
                      <span className="text-xs font-medium bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full">
                        {recorded}/{total}
                      </span>
                    ) : null}
                    <Link
                      href={`/teacher/attendance/${c.id}`}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Absen
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Quick actions */}
      <section>
        <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
          Aksi Cepat
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/teacher/attendance" className="flex flex-col gap-1 rounded-xl border bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
            <span className="font-medium text-sm">Input Absensi</span>
            <span className="text-xs text-muted-foreground">Catat kehadiran hari ini</span>
          </Link>
          <Link href="/teacher/announcements" className="flex flex-col gap-1 rounded-xl border bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
            <span className="font-medium text-sm">Pengumuman</span>
            <span className="text-xs text-muted-foreground">Kirim info ke orang tua</span>
          </Link>
        </div>
      </section>
    </div>
  )
}
