import { z } from 'zod'
import { router, schoolProcedure } from '@/server/trpc'
import { SubmitAttendanceSchema } from '@sekolahq/validators'
import { withModuleActive } from '@/server/middleware/auth'
import { MODULE_IDS } from '@sekolahq/constants'

const withAttendance = schoolProcedure.use(withModuleActive(MODULE_IDS.ATTENDANCE))

export const attendanceRouter = router({
  getClassStudents: withAttendance
    .input(z.object({ classId: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.student.findMany({
        where: { classId: input.classId, schoolId: ctx.schoolId, isActive: true },
        include: { user: { select: { avatarUrl: true } } },
        orderBy: { name: 'asc' },
      })
    }),

  getTodayAttendance: withAttendance
    .input(z.object({ classId: z.string().cuid(), date: z.string() }))
    .query(async ({ ctx, input }) => {
      const date = new Date(input.date)
      return ctx.db.attendanceRecord.findMany({
        where: {
          schoolId: ctx.schoolId,
          classId: input.classId,
          date,
        },
      })
    }),

  submit: withAttendance
    .input(SubmitAttendanceSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = (ctx.session?.user as { id?: string })?.id!
      const date = new Date(input.date)
      const recordedAt = new Date(input.recordedAt)

      const results = await ctx.db.$transaction(
        input.records.map((record) =>
          ctx.db.attendanceRecord.upsert({
            where: {
              schoolId_studentId_date: {
                schoolId: ctx.schoolId!,
                studentId: record.studentId,
                date,
              },
            },
            create: {
              schoolId: ctx.schoolId!,
              studentId: record.studentId,
              classId: input.classId,
              date,
              status: record.status,
              notes: record.notes,
              recordedBy: userId,
              recordedAt,
              syncedAt: new Date(),
            },
            update: {
              status: record.status,
              notes: record.notes,
              recordedAt,
              syncedAt: new Date(),
            },
          })
        )
      )

      return { saved: results.length, date: input.date }
    }),

  getStudentHistory: withAttendance
    .input(
      z.object({
        studentId: z.string().cuid(),
        month: z.number().int().min(1).max(12),
        year: z.number().int().min(2020),
      })
    )
    .query(async ({ ctx, input }) => {
      const startDate = new Date(input.year, input.month - 1, 1)
      const endDate = new Date(input.year, input.month, 0)

      return ctx.db.attendanceRecord.findMany({
        where: {
          schoolId: ctx.schoolId,
          studentId: input.studentId,
          date: { gte: startDate, lte: endDate },
        },
        orderBy: { date: 'asc' },
      })
    }),
})
