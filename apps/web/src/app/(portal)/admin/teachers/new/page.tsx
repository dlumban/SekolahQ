import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { AddTeacherForm } from '@/components/admin/AddTeacherForm'

export default async function AddTeacherPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  return (
    <div className="p-4 md:p-6 max-w-lg">
      <div className="mb-6">
        <a href="/admin/teachers" className="text-sm text-muted-foreground hover:text-foreground">
          ← Kembali
        </a>
        <h1 className="text-xl font-semibold mt-2">Tambah Guru</h1>
      </div>
      <AddTeacherForm />
    </div>
  )
}
