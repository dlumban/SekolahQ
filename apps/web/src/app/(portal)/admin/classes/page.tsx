import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { CreateClassForm } from '@/components/admin/CreateClassForm'

export default async function AdminClassesPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const schoolId = user.schoolId

  const activeYear = await db.academicYear.findFirst({
    where: { schoolId, isActive: true },
  })

  const classes = activeYear
    ? await db.schoolClass.findMany({
        where: { schoolId, academicYearId: activeYear.id },
        include: {
          _count: { select: { students: { where: { isActive: true } } } },
        },
        orderBy: [{ grade: 'asc' }, { name: 'asc' }],
      })
    : []

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-semibold">Data Kelas</h1>
          {activeYear && (
            <p className="text-sm text-muted-foreground mt-0.5">
              {activeYear.year} · Semester {activeYear.semester}
            </p>
          )}
        </div>
        {activeYear && <CreateClassForm />}
      </div>

      {classes.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>Belum ada data kelas untuk tahun ajaran aktif.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {classes.map((c) => (
            <Link
              key={c.id}
              href={`/admin/classes/${c.id}`}
              className="rounded-xl border bg-white p-4 hover:shadow-md transition-shadow"
            >
              <p className="text-lg font-bold">{c.name}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {c._count.students} siswa aktif
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
