import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { StudentList } from '@/components/admin/StudentList'

export default async function AdminStudentsPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const schoolId = user.schoolId

  const [students, classes] = await Promise.all([
    db.student.findMany({
      where: { schoolId, isActive: true },
      include: {
        class: { select: { name: true, grade: true } },
        parent: { select: { name: true, phone: true } },
      },
      orderBy: [{ class: { grade: 'asc' } }, { name: 'asc' }],
    }),
    db.schoolClass.findMany({
      where: {
        schoolId,
        academicYear: { isActive: true },
      },
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
    }),
  ])

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-xl font-semibold">Data Siswa</h1>
        <div className="flex gap-2">
          <Link
            href="/admin/students/import"
            className="text-sm font-medium border px-4 py-2 rounded-lg hover:bg-muted transition-colors"
          >
            Import Excel
          </Link>
          <Link
            href="/admin/students/new"
            className="text-sm font-medium bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            + Tambah Siswa
          </Link>
        </div>
      </div>

      <StudentList
        students={students.map((s) => ({
          id: s.id,
          nis: s.nis,
          name: s.name,
          isActive: s.isActive,
          className: s.class.name,
          grade: s.class.grade,
          parentName: s.parent?.name ?? null,
          parentPhone: s.parent?.phone ?? null,
        }))}
        classes={classes.map((c) => ({ id: c.id, name: c.name, grade: c.grade }))}
      />
    </div>
  )
}
