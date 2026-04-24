import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { AddStudentForm } from '@/components/admin/AddStudentForm'

export default async function AddStudentPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const classes = await db.schoolClass.findMany({
    where: { schoolId: user.schoolId, academicYear: { isActive: true } },
    orderBy: [{ grade: 'asc' }, { name: 'asc' }],
  })

  return (
    <div className="p-4 md:p-6 max-w-lg">
      <div className="mb-6">
        <a href="/admin/students" className="text-sm text-muted-foreground hover:text-foreground">
          ← Kembali
        </a>
        <h1 className="text-xl font-semibold mt-2">Tambah Siswa</h1>
      </div>
      <AddStudentForm classes={classes.map((c) => ({ id: c.id, name: c.name, grade: c.grade }))} />
    </div>
  )
}
