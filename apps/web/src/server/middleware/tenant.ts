import { TRPCError } from '@trpc/server'
import { t } from '../trpc-instance'

export const withSchool = t.middleware(async ({ ctx, next }) => {
  if (!ctx.schoolId) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'No school context — ensure schoolId is in session',
    })
  }

  // Verify school is active
  const school = await ctx.db.school.findUnique({
    where: { id: ctx.schoolId, isActive: true },
    select: { id: true },
  })

  if (!school) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'School not found or inactive' })
  }

  return next({ ctx: { ...ctx, schoolId: ctx.schoolId } })
})
