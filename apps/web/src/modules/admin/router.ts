import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { router, schoolProcedure } from '@/server/trpc'
import { withRole } from '@/server/middleware/auth'
import { ROLES } from '@sekolahq/constants'

const withAdmin = schoolProcedure.use(
  withRole(ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA)
)

// ─── STUDENTS ────────────────────────────────────────────────────

export const adminRouter = router({
  getStudents: withAdmin
    .input(
      z.object({
        classId: z.string().cuid().optional(),
        search: z.string().optional(),
        includeInactive: z.boolean().default(false),
      })
    )
    .query(async ({ ctx, input }) => {
      return ctx.db.student.findMany({
        where: {
          schoolId: ctx.schoolId!,
          ...(input.includeInactive ? {} : { isActive: true }),
          ...(input.classId ? { classId: input.classId } : {}),
          ...(input.search
            ? {
                OR: [
                  { name: { contains: input.search, mode: 'insensitive' } },
                  { nis: { contains: input.search, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        include: {
          class: { select: { name: true, grade: true } },
          user: { select: { phone: true } },
          parent: { select: { name: true, phone: true } },
        },
        orderBy: [{ class: { grade: 'asc' } }, { name: 'asc' }],
      })
    }),

  createStudent: withAdmin
    .input(
      z.object({
        nis: z.string().min(1),
        nisn: z.string().optional(),
        name: z.string().min(2),
        classId: z.string().cuid(),
        parentPhone: z.string().regex(/^\+62\d{9,12}$/).optional(),
        parentName: z.string().min(2).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.student.findUnique({
        where: { schoolId_nis: { schoolId: ctx.schoolId!, nis: input.nis } },
      })
      if (existing) throw new TRPCError({ code: 'CONFLICT', message: 'NIS sudah digunakan' })

      let parentUserId: string | undefined

      if (input.parentPhone && input.parentName) {
        const existingParent = await ctx.db.user.findFirst({
          where: { schoolId: ctx.schoolId, phone: input.parentPhone },
        })

        if (existingParent) {
          parentUserId = existingParent.id
        } else {
          const newParent = await ctx.db.user.create({
            data: {
              schoolId: ctx.schoolId!,
              phone: input.parentPhone,
              name: input.parentName,
              role: 'ORANG_TUA',
            },
          })
          parentUserId = newParent.id
        }
      }

      return ctx.db.student.create({
        data: {
          schoolId: ctx.schoolId!,
          nis: input.nis,
          nisn: input.nisn,
          name: input.name,
          classId: input.classId,
          parentUserId,
        },
      })
    }),

  updateStudent: withAdmin
    .input(
      z.object({
        studentId: z.string().cuid(),
        name: z.string().min(2).optional(),
        classId: z.string().cuid().optional(),
        nisn: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { studentId, ...data } = input
      return ctx.db.student.update({
        where: { id: studentId, schoolId: ctx.schoolId },
        data,
      })
    }),

  toggleStudentActive: withAdmin
    .input(z.object({ studentId: z.string().cuid(), isActive: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.student.update({
        where: { id: input.studentId, schoolId: ctx.schoolId },
        data: { isActive: input.isActive },
      })
    }),

  // ─── TEACHERS ────────────────────────────────────────────────

  getTeachers: withAdmin
    .input(z.object({ search: z.string().optional(), includeInactive: z.boolean().default(false) }))
    .query(async ({ ctx, input }) => {
      return ctx.db.teacher.findMany({
        where: {
          schoolId: ctx.schoolId!,
          ...(input.includeInactive ? {} : { isActive: true }),
          ...(input.search
            ? { user: { name: { contains: input.search, mode: 'insensitive' } } }
            : {}),
        },
        include: {
          user: { select: { id: true, name: true, phone: true, role: true } },
        },
        orderBy: { user: { name: 'asc' } },
      })
    }),

  createTeacher: withAdmin
    .input(
      z.object({
        name: z.string().min(2),
        phone: z.string().regex(/^\+62\d{9,12}$/),
        nip: z.string().optional(),
        role: z.enum(['GURU', 'WALI_KELAS', 'GURU_BK']).default('GURU'),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.user.findFirst({
        where: { schoolId: ctx.schoolId, phone: input.phone },
      })
      if (existing) throw new TRPCError({ code: 'CONFLICT', message: 'Nomor HP sudah terdaftar' })

      const user = await ctx.db.user.create({
        data: {
          schoolId: ctx.schoolId!,
          phone: input.phone,
          name: input.name,
          role: input.role,
        },
      })

      return ctx.db.teacher.create({
        data: { schoolId: ctx.schoolId!, nip: input.nip, userId: user.id },
      })
    }),

  updateTeacher: withAdmin
    .input(
      z.object({
        teacherId: z.string().cuid(),
        name: z.string().min(2).optional(),
        nip: z.string().optional(),
        role: z.enum(['GURU', 'WALI_KELAS', 'GURU_BK']).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const teacher = await ctx.db.teacher.findUnique({
        where: { id: input.teacherId, schoolId: ctx.schoolId },
        select: { userId: true },
      })
      if (!teacher) throw new TRPCError({ code: 'NOT_FOUND' })

      const { teacherId, name, nip, role } = input
      if (name || role) {
        await ctx.db.user.update({
          where: { id: teacher.userId },
          data: { ...(name ? { name } : {}), ...(role ? { role } : {}) },
        })
      }
      return ctx.db.teacher.update({
        where: { id: teacherId },
        data: { ...(nip !== undefined ? { nip } : {}) },
      })
    }),

  toggleTeacherActive: withAdmin
    .input(z.object({ teacherId: z.string().cuid(), isActive: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.teacher.update({
        where: { id: input.teacherId, schoolId: ctx.schoolId },
        data: { isActive: input.isActive },
      })
    }),

  // ─── CLASSES ─────────────────────────────────────────────────

  getClasses: withAdmin
    .query(async ({ ctx }) => {
      const activeYear = await ctx.db.academicYear.findFirst({
        where: { schoolId: ctx.schoolId, isActive: true },
      })
      if (!activeYear) return []

      return ctx.db.schoolClass.findMany({
        where: { schoolId: ctx.schoolId, academicYearId: activeYear.id },
        include: {
          _count: { select: { students: { where: { isActive: true } } } },
        },
        orderBy: [{ grade: 'asc' }, { name: 'asc' }],
      })
    }),

  createClass: withAdmin
    .input(z.object({ name: z.string().min(1), grade: z.number().int().min(1).max(13) }))
    .mutation(async ({ ctx, input }) => {
      const activeYear = await ctx.db.academicYear.findFirst({
        where: { schoolId: ctx.schoolId, isActive: true },
      })
      if (!activeYear) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Tidak ada tahun ajaran aktif' })

      return ctx.db.schoolClass.create({
        data: {
          schoolId: ctx.schoolId!,
          academicYearId: activeYear.id,
          name: input.name,
          grade: input.grade,
        },
      })
    }),

  createAcademicYear: withAdmin
    .input(
      z.object({
        year: z.string().min(4),
        semester: z.number().int().min(1).max(2),
        startDate: z.string().datetime().optional(),
        endDate: z.string().datetime().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.academicYear.updateMany({
        where: { schoolId: ctx.schoolId, isActive: true },
        data: { isActive: false },
      })
      const startYear = parseInt(input.year.split('/')[0] ?? '2025')
      const startDate = input.startDate
        ? new Date(input.startDate)
        : new Date(startYear, input.semester === 1 ? 6 : 11, 1)
      const endDate = input.endDate
        ? new Date(input.endDate)
        : new Date(startYear + (input.semester === 1 ? 0 : 1), input.semester === 1 ? 11 : 4, 30)

      return ctx.db.academicYear.create({
        data: {
          schoolId: ctx.schoolId!,
          year: input.year,
          semester: input.semester,
          isActive: true,
          startDate,
          endDate,
        },
      })
    }),

  bulkCreateStudents: withAdmin
    .input(
      z.array(
        z.object({
          nis: z.string().min(1),
          name: z.string().min(2),
          classId: z.string().cuid(),
          nisn: z.string().optional(),
          parentName: z.string().optional(),
          parentPhone: z.string().regex(/^\+62\d{9,12}$/).optional(),
        })
      ).min(1).max(500)
    )
    .mutation(async ({ ctx, input }) => {
      let created = 0
      let skipped = 0
      const errors: string[] = []

      for (const row of input) {
        try {
          const existing = await ctx.db.student.findUnique({
            where: { schoolId_nis: { schoolId: ctx.schoolId!, nis: row.nis } },
          })
          if (existing) { skipped++; continue }

          let parentUserId: string | undefined
          if (row.parentPhone && row.parentName) {
            const existingParent = await ctx.db.user.findFirst({
              where: { schoolId: ctx.schoolId, phone: row.parentPhone },
            })
            parentUserId = existingParent?.id
            if (!parentUserId) {
              const p = await ctx.db.user.create({
                data: { schoolId: ctx.schoolId!, phone: row.parentPhone, name: row.parentName, role: 'ORANG_TUA' },
              })
              parentUserId = p.id
            }
          }

          await ctx.db.student.create({
            data: {
              schoolId: ctx.schoolId!,
              nis: row.nis,
              nisn: row.nisn,
              name: row.name,
              classId: row.classId,
              parentUserId,
            },
          })
          created++
        } catch {
          errors.push(row.nis)
        }
      }

      return { created, skipped, errors }
    }),

  // ─── OVERVIEW ────────────────────────────────────────────────

  getDashboardStats: withAdmin
    .query(async ({ ctx }) => {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const [studentCount, teacherCount, attendanceToday, overdueInvoices] = await Promise.all([
        ctx.db.student.count({ where: { schoolId: ctx.schoolId, isActive: true } }),
        ctx.db.teacher.count({ where: { schoolId: ctx.schoolId, isActive: true } }),
        ctx.db.attendanceRecord.count({ where: { schoolId: ctx.schoolId, date: today } }),
        ctx.db.invoice.count({ where: { schoolId: ctx.schoolId, status: 'OVERDUE' } }),
      ])

      return { studentCount, teacherCount, attendanceToday, overdueInvoices }
    }),
})
