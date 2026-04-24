import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import type { Role } from '@sekolahq/constants'

export default async function TeacherAttendancePage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; schoolId?: string; role?: Role }
  if (!user.schoolId) redirect('/login')

  // Load classes the teacher is homeroom for, or all classes for KEPALA_SEKOLAH/TATA_USAHA
  const isAdmin = user.role === 'KEPALA_SEKOLAH' || user.role === 'TATA_USAHA'

  const classes = await db.schoolClass.findMany({
    where: {
      schoolId: user.schoolId,
      academicYear: { isActive: true },
      ...(isAdmin ? {} : { homeroomTeacherId: user.id }),
    },
    include: {
      _count: { select: { students: { where: { isActive: true } } } },
      academicYear: { select: { year: true, semester: true } },
    },
    orderBy: [{ grade: 'asc' }, { name: 'asc' }],
  })

  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Input Absensi</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{today}</p>
      </div>

      {classes.length === 0 ? (
        <div className="rounded-xl border bg-white p-8 text-center">
          <p className="text-muted-foreground text-sm">
            Tidak ada kelas yang terdaftar untuk akun ini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-medium text-muted-foreground">Pilih kelas:</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {classes.map((cls: { id: string; name: string; _count: { students: number }; academicYear: { year: string; semester: number } }) => (
              <Link
                key={cls.id}
                href={`/teacher/attendance/${cls.id}`}
                className="flex items-center justify-between rounded-xl border bg-white px-5 py-4 shadow-sm hover:shadow-md hover:border-primary/40 transition-all"
              >
                <div>
                  <p className="font-semibold text-lg">Kelas {cls.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {cls._count.students} siswa aktif · TA {cls.academicYear.year} Sem {cls.academicYear.semester}
                  </p>
                </div>
                <svg className="w-5 h-5 text-muted-foreground shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
