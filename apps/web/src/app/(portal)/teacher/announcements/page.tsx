import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { AnnouncementFeed } from '@/components/announcements/AnnouncementFeed'

export default async function TeacherAnnouncementsPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <div className="p-4 md:p-6 space-y-6">
      <h1 className="text-xl font-semibold">Pengumuman</h1>
      <AnnouncementFeed canCreate />
    </div>
  )
}
