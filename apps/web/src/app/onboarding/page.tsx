import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard'

export default async function OnboardingPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { schoolId?: string; role?: string }
  if (!user.schoolId) redirect('/login')
  if (!['KEPALA_SEKOLAH', 'TATA_USAHA'].includes(user.role ?? '')) redirect('/admin')

  const school = await db.school.findUnique({
    where: { id: user.schoolId },
    select: { id: true, name: true },
  })

  const activeYear = await db.academicYear.findFirst({
    where: { schoolId: user.schoolId, isActive: true },
  })

  if (activeYear) redirect('/admin')

  return (
    <div className="min-h-screen bg-muted/30 flex items-start justify-center pt-12 px-4 pb-12">
      <div className="w-full max-w-lg">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-sm">
            S
          </div>
          <span className="font-semibold text-lg">SekolahQ</span>
        </div>

        <OnboardingWizard schoolName={school?.name ?? ''} />
      </div>
    </div>
  )
}
