import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'
import { EditTeacherForm } from '@/components/admin/EditTeacherForm'

export default async function EditTeacherPage({
  params,
}: {
  params: Promise<{ teacherId: string }>
}): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const { teacherId } = await params

  const teacher = await db.teacher.findUnique({
    where: { id: teacherId, schoolId: user.schoolId },
    include: { user: { select: { name: true, phone: true, role: true } } },
  })

  if (!teacher) redirect('/admin/teachers')

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-lg">
      <div>
        <Link href="/admin/teachers" className="text-sm text-muted-foreground hover:text-foreground">
          ← Data Guru
        </Link>
        <h1 className="text-xl font-semibold mt-2">Edit Guru</h1>
        <p className="text-sm text-muted-foreground">{teacher.user.phone}</p>
      </div>

      <div className="rounded-xl border bg-white p-6">
        <EditTeacherForm
          teacher={{
            id: teacher.id,
            name: teacher.user.name ?? '',
            phone: teacher.user.phone,
            nip: teacher.nip ?? '',
            role: teacher.user.role as 'GURU' | 'WALI_KELAS' | 'GURU_BK',
            isActive: teacher.isActive,
          }}
        />
      </div>
    </div>
  )
}
