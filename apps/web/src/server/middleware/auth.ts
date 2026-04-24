import { TRPCError } from '@trpc/server'
import type { Role } from '@sekolahq/constants'
import { t } from '../trpc-instance'

export function withRole(...allowedRoles: Role[]) {
  return t.middleware(({ ctx, next }) => {
    const role = (ctx.session?.user as { role?: Role })?.role

    if (!role || !allowedRoles.includes(role)) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: `Role ${role} is not allowed. Required: ${allowedRoles.join(', ')}`,
      })
    }

    return next({ ctx })
  })
}

export function withModuleActive(moduleId: string) {
  return t.middleware(async ({ ctx, next }) => {
    if (!ctx.schoolId) {
      throw new TRPCError({ code: 'FORBIDDEN' })
    }

    const config = await ctx.db.schoolModuleConfig.findUnique({
      where: {
        schoolId_moduleId: { schoolId: ctx.schoolId, moduleId },
      },
      select: { isActive: true },
    })

    if (!config?.isActive) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: `Module '${moduleId}' is not active for this school`,
      })
    }

    return next({ ctx })
  })
}
