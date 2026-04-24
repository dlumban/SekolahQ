import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { EditStudentForm } from '@/components/admin/EditStudentForm'

export default async function EditStudentPage({
  params,
}: {
  params: Promise<{ studentId: string }>
}): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const { studentId } = await params

  const [student, classes] = await Promise.all([
    db.student.findUnique({
      where: { id: studentId, schoolId: user.schoolId },
      include: {
        class: true,
        parent: { select: { id: true, name: true, phone: true } },
      },
    }),
    db.schoolClass.findMany({
      where: { schoolId: user.schoolId, academicYear: { isActive: true } },
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
    }),
  ])

  if (!student) redirect('/admin/students')

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-lg">
      <div>
        <Link href="/admin/students" className="text-sm text-muted-foreground hover:text-foreground">
          ← Data Siswa
        </Link>
        <h1 className="text-xl font-semibold mt-2">Edit Siswa</h1>
        <p className="text-sm text-muted-foreground">{student.nis}</p>
      </div>

      <div className="rounded-xl border bg-white p-6">
        <EditStudentForm
          student={{
            id: student.id,
            nis: student.nis,
            nisn: student.nisn ?? '',
            name: student.name,
            classId: student.classId,
            isActive: student.isActive,
            parentName: student.parent?.name ?? '',
            parentPhone: student.parent?.phone ?? '',
          }}
          classes={classes.map((c) => ({ id: c.id, name: c.name, grade: c.grade }))}
        />
      </div>
    </div>
  )
}
