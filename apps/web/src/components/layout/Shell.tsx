import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import type { NavItem } from '@/modules/_registry/types'

interface ShellProps {
  children: React.ReactNode
  navItems: NavItem[]
  schoolName?: string
}

export function Shell({ children, navItems, schoolName }: ShellProps): React.JSX.Element {
  return (
    <div className="flex h-dvh bg-muted/30">
      <Sidebar items={navItems} schoolName={schoolName} />

      <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto pb-16 md:pb-0">
          {children}
        </div>
      </main>

      <BottomNav items={navItems} />
    </div>
  )
}
