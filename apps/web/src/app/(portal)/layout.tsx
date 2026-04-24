import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { Shell } from '@/components/layout/Shell'
import { getActiveModules } from '@/modules/_registry'
import { db } from '@/server/db'
import type { NavItem } from '@/modules/_registry/types'
import type { Role, ModuleId } from '@sekolahq/constants'

export default async function PortalLayout({ children }: { children: React.ReactNode }): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; role?: Role; schoolId?: string }
  const { role, schoolId } = user

  if (!role || !schoolId) redirect('/login')

  const school = await db.school.findUnique({
    where: { id: schoolId },
    include: { moduleConfigs: { where: { isActive: true }, select: { moduleId: true } } },
  })

  if (!school) redirect('/login')

  const activeModuleIds = school.moduleConfigs.map((c: { moduleId: string }) => c.moduleId.toLowerCase() as ModuleId)
  const activeModules = getActiveModules(activeModuleIds)

  const navItems: NavItem[] = activeModules
    .flatMap((m) => m.navItems)
    .filter((item) => item.roles.includes(role))

  // Deduplicate by href
  const seen = new Set<string>()
  const dedupedNav = navItems.filter((item) => {
    if (seen.has(item.href)) return false
    seen.add(item.href)
    return true
  })

  return (
    <Shell navItems={dedupedNav} schoolName={school.name}>
      {children}
    </Shell>
  )
}
