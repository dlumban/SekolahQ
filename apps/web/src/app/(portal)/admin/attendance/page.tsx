import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'

const STATUS_LABEL: Record<string, string> = {
  HADIR: 'Hadir',
  SAKIT: 'Sakit',
  IZIN: 'Izin',
  ALPHA: 'Alpha',
}

const STATUS_COLOR: Record<string, string> = {
  HADIR: 'text-green-600 bg-green-50',
  SAKIT: 'text-yellow-600 bg-yellow-50',
  IZIN: 'text-blue-600 bg-blue-50',
  ALPHA: 'text-red-600 bg-red-50',
}

export default async function AdminAttendancePage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const schoolId = user.schoolId
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [classes, todayRecords] = await Promise.all([
    db.schoolClass.findMany({
      where: { schoolId, academicYear: { isActive: true } },
      include: {
        _count: { select: { students: { where: { isActive: true } } } },
      },
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
    }),
    db.attendanceRecord.groupBy({
      by: ['classId', 'status'],
      where: { schoolId, date: today },
      _count: { _all: true },
    }),
  ])

  const recordsByClass = todayRecords.reduce<Record<string, Record<string, number>>>(
    (acc, r) => {
      if (!acc[r.classId]) acc[r.classId] = {}
      const bucket = acc[r.classId] as Record<string, number>
      bucket[r.status] = r._count._all
      return acc
    },
    {}
  )

  const todayStr = today.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Rekap Absensi</h1>
        <p className="text-sm text-muted-foreground mt-1 capitalize">{todayStr}</p>
      </div>

      {classes.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          Belum ada kelas untuk tahun ajaran aktif.
        </div>
      ) : (
        <div className="space-y-3">
          {classes.map((c) => {
            const records = recordsByClass[c.id] ?? {}
            const totalRecorded = Object.values(records).reduce((s, n) => s + n, 0)
            const totalStudents = c._count.students
            const hadir = records['HADIR'] ?? 0
            const recorded = totalRecorded > 0

            return (
              <div key={c.id} className="rounded-xl border bg-white p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-medium text-sm">Kelas {c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {recorded
                        ? `${totalRecorded}/${totalStudents} tercatat`
                        : `${totalStudents} siswa · belum absen`}
                    </p>
                  </div>
                  {recorded && (
                    <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                      {Math.round((hadir / totalStudents) * 100)}% hadir
                    </span>
                  )}
                </div>

                {recorded && (
                  <div className="flex gap-2 flex-wrap">
                    {(['HADIR', 'SAKIT', 'IZIN', 'ALPHA'] as const).map((status) =>
                      (records[status] ?? 0) > 0 ? (
                        <span
                          key={status}
                          className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[status]}`}
                        >
                          {STATUS_LABEL[status]}: {records[status]}
                        </span>
                      ) : null
                    )}
                  </div>
                )}

                {!recorded && (
                  <div className="h-1 rounded-full bg-muted" />
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="rounded-xl border bg-muted/30 p-4">
        <p className="text-xs text-muted-foreground">
          Absensi dicatat oleh wali kelas masing-masing. Lihat detail per kelas di{' '}
          <Link href="/admin/classes" className="text-primary hover:underline">
            halaman kelas
          </Link>
          .
        </p>
      </div>
    </div>
  )
}
