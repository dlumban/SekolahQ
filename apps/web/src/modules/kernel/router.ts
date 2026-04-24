import { z } from 'zod'
import { router, publicProcedure, protectedProcedure, schoolProcedure } from '@/server/trpc'

export const kernelRouter = router({
  getConfig: schoolProcedure.query(async ({ ctx }) => {
    const school = await ctx.db.school.findUnique({
      where: { id: ctx.schoolId },
      include: {
        moduleConfigs: {
          where: { isActive: true },
          select: { moduleId: true },
        },
      },
    })

    return {
      school,
      activeModules: school?.moduleConfigs.map((c: { moduleId: string }) => c.moduleId) ?? [],
    }
  }),

  getNotifications: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(20) }))
    .query(async ({ ctx, input }) => {
      const userId = (ctx.session?.user as { id?: string })?.id
      if (!userId) return { items: [], unreadCount: 0 }

      const [items, unreadCount] = await Promise.all([
        ctx.db.notification.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: input.limit,
        }),
        ctx.db.notification.count({ where: { userId, isRead: false } }),
      ])

      return { items, unreadCount }
    }),

  markNotificationRead: protectedProcedure
    .input(z.object({ notificationId: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const userId = (ctx.session?.user as { id?: string })?.id
      await ctx.db.notification.update({
        where: { id: input.notificationId, userId },
        data: { isRead: true, readAt: new Date() },
      })
      return { success: true }
    }),

  toggleModule: schoolProcedure
    .input(
      z.object({
        moduleId: z.string(),
        enable: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.schoolModuleConfig.upsert({
        where: {
          schoolId_moduleId: {
            schoolId: ctx.schoolId,
            moduleId: input.moduleId,
          },
        },
        create: {
          schoolId: ctx.schoolId,
          moduleId: input.moduleId,
          isActive: input.enable,
          enabledAt: input.enable ? new Date() : undefined,
        },
        update: {
          isActive: input.enable,
          enabledAt: input.enable ? new Date() : undefined,
          disabledAt: !input.enable ? new Date() : undefined,
        },
      })

      return { success: true, moduleId: input.moduleId, isActive: input.enable }
    }),
})
