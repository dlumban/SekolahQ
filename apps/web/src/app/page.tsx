import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'

export default async function RootPage() {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  const role = (session.user as { role?: string }).role

  switch (role) {
    case 'ORANG_TUA':
      redirect('/parent')
      break
    case 'GURU':
    case 'WALI_KELAS':
    case 'GURU_BK':
      redirect('/teacher')
      break
    case 'SISWA':
      redirect('/student')
      break
    case 'KEPALA_SEKOLAH':
    case 'TATA_USAHA':
    case 'FINANCE_STAFF':
      redirect('/admin')
      break
    default:
      redirect('/login')
  }
}
