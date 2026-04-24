import { z } from 'zod'
import { router, schoolProcedure } from '@/server/trpc'
import { withRole } from '@/server/middleware/auth'
import { ROLES } from '@sekolahq/constants'

const withStaff = schoolProcedure.use(
  withRole(ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA, ROLES.GURU, ROLES.WALI_KELAS, ROLES.GURU_BK)
)

export const announcementsRouter = router({
  list: schoolProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(20), cursor: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const items = await ctx.db.announcement.findMany({
        where: { schoolId: ctx.schoolId },
        orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
      })

      let nextCursor: string | undefined
      if (items.length > input.limit) {
        nextCursor = items.pop()!.id
      }

      return { items, nextCursor }
    }),

  create: withStaff
    .input(
      z.object({
        title: z.string().min(3).max(200),
        content: z.string().min(10),
        targetType: z.enum(['ALL', 'ORANG_TUA', 'SISWA', 'GURU']).default('ALL'),
        isPinned: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const authorId = (ctx.session!.user as { id?: string }).id!
      return ctx.db.announcement.create({
        data: {
          schoolId: ctx.schoolId!,
          authorId,
          title: input.title,
          content: input.content,
          targetType: input.targetType,
          isPinned: input.isPinned,
        },
      })
    }),

  delete: withStaff
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const authorId = (ctx.session!.user as { id?: string }).id!
      const ann = await ctx.db.announcement.findUnique({ where: { id: input.id, schoolId: ctx.schoolId } })
      if (!ann) return { success: false }

      const userRole = (ctx.session!.user as { role?: string }).role
      const isAdmin = [ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA].includes(userRole as never)
      if (!isAdmin && ann.authorId !== authorId) {
        return { success: false }
      }

      await ctx.db.announcement.delete({ where: { id: input.id } })
      return { success: true }
    }),
})
