import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { ImportStudentsForm } from '@/components/admin/ImportStudentsForm'

export default async function ImportStudentsPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const classes = await db.schoolClass.findMany({
    where: { schoolId: user.schoolId, academicYear: { isActive: true } },
    orderBy: [{ grade: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true, grade: true },
  })

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-2xl">
      <div>
        <Link href="/admin/students" className="text-sm text-muted-foreground hover:text-foreground">
          ← Data Siswa
        </Link>
        <h1 className="text-xl font-semibold mt-2">Import Siswa dari Excel</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload file Excel (.xlsx) atau CSV untuk menambahkan siswa secara massal.
        </p>
      </div>

      <ImportStudentsForm classes={classes} />
    </div>
  )
}
