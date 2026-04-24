import type { ModuleId } from '@sekolahq/constants'
import { MODULE_DEPENDENCIES, ALWAYS_ACTIVE_MODULES } from '@sekolahq/constants'
import type { SekolahQModule } from './types'
import { kernelModule } from '../kernel'
import { attendanceModule } from '../attendance'
import { financeModule } from '../finance'

const ALL_MODULES: SekolahQModule[] = [
  kernelModule,
  attendanceModule,
  financeModule,
]

export const moduleRegistry = new Map<ModuleId, SekolahQModule>(
  ALL_MODULES.map((m) => [m.id, m])
)

export function getModule(id: ModuleId): SekolahQModule | undefined {
  return moduleRegistry.get(id)
}

export function getActiveModules(activeModuleIds: ModuleId[]): SekolahQModule[] {
  return activeModuleIds
    .map((id) => moduleRegistry.get(id))
    .filter((m): m is SekolahQModule => m !== undefined)
}

export function validateDependencies(
  moduleId: ModuleId,
  activeModuleIds: ModuleId[]
): { valid: boolean; missing: ModuleId[] } {
  const deps = MODULE_DEPENDENCIES[moduleId] ?? []
  const missing = deps.filter((dep) => !activeModuleIds.includes(dep))
  return { valid: missing.length === 0, missing }
}

export function isAlwaysActive(moduleId: ModuleId): boolean {
  return ALWAYS_ACTIVE_MODULES.includes(moduleId)
}

export { type SekolahQModule }
