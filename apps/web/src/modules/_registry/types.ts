import type { ModuleId } from '@sekolahq/constants'
import type { Role } from '@sekolahq/constants'

export interface NavItem {
  label: string
  href: string
  icon: string
  roles: Role[]
}

export interface RouteDefinition {
  path: string
  roles: Role[]
}

export interface SekolahQModule {
  id: ModuleId
  version: string
  displayName: string
  description: string
  icon: string
  dependencies: ModuleId[]
  alwaysActive: boolean
  navItems: NavItem[]
  routes: RouteDefinition[]
  onEnable?: (schoolId: string) => Promise<void>
  onDisable?: (schoolId: string) => Promise<void>
}
