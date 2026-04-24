import { z } from 'zod'
import { TRPCError } from '@trpc/server'
import { router, schoolProcedure } from '@/server/trpc'
import { withModuleActive, withRole } from '@/server/middleware/auth'
import { MODULE_IDS, ROLES } from '@sekolahq/constants'

const withFinance = schoolProcedure.use(withModuleActive(MODULE_IDS.FINANCE))
const withFinanceAdmin = withFinance.use(
  withRole(ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA, ROLES.FINANCE_STAFF)
)

const PAYMENT_METHODS = ['VA_BCA', 'VA_MANDIRI', 'VA_BNI', 'VA_BRI', 'QRIS', 'GOPAY', 'OVO', 'DANA'] as const

export const financeRouter = router({
  // ── Parent / Student views ────────────────────────────────────

  getMyInvoices: withFinance
    .input(
      z.object({
        studentId: z.string().cuid(),
        status: z.enum(['PENDING', 'PAID', 'PARTIAL', 'OVERDUE']).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      return ctx.db.invoice.findMany({
        where: {
          schoolId: ctx.schoolId,
          studentId: input.studentId,
          ...(input.status ? { status: input.status } : {}),
        },
        orderBy: { dueDate: 'desc' },
      })
    }),

  getInvoiceDetail: withFinance
    .input(z.object({ invoiceId: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findUnique({
        where: { id: input.invoiceId, schoolId: ctx.schoolId },
        include: {
          student: { select: { name: true, nis: true } },
          payments: {
            where: { status: 'PAID' },
            orderBy: { createdAt: 'desc' },
          },
        },
      })
      if (!invoice) throw new TRPCError({ code: 'NOT_FOUND' })
      return invoice
    }),

  initiatePayment: withFinance
    .input(
      z.object({
        invoiceId: z.string().cuid(),
        method: z.enum(PAYMENT_METHODS),
        amount: z.number().int().positive(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findUnique({
        where: { id: input.invoiceId, schoolId: ctx.schoolId },
      })
      if (!invoice) throw new TRPCError({ code: 'NOT_FOUND', message: 'Invoice tidak ditemukan' })
      if (invoice.status === 'PAID') throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invoice sudah lunas' })

      const remaining = invoice.amount - invoice.paidAmount
      if (input.amount > remaining) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: `Jumlah melebihi sisa tagihan (Rp ${remaining.toLocaleString('id-ID')})` })
      }

      const idempotencyKey = `${input.invoiceId}-${input.method}-${Date.now()}`

      const payment = await ctx.db.payment.create({
        data: {
          schoolId: ctx.schoolId!,
          invoiceId: input.invoiceId,
          amount: input.amount,
          method: input.method,
          idempotencyKey,
          status: 'PENDING',
        },
      })

      // TODO: Replace with real Xendit/Midtrans call
      const bankCode = input.method.startsWith('VA_') ? input.method.replace('VA_', '') : null

      return {
        paymentId: payment.id,
        method: input.method,
        amount: input.amount,
        bankCode,
        vaNumber: bankCode ? `${bankCode === 'BCA' ? '70017' : '88810'}${Math.floor(1000000000 + Math.random() * 9000000000)}` : null,
        qrisUrl: input.method === 'QRIS' ? '/api/placeholder-qris' : null,
        ewalletDeeplink: ['GOPAY', 'OVO', 'DANA'].includes(input.method) ? `${input.method.toLowerCase()}://pay` : null,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      }
    }),

  // ── Admin views ───────────────────────────────────────────────

  getDashboard: withFinanceAdmin.query(async ({ ctx }) => {
    const [total, collected, overdueCount, pendingCount, recentPayments] = await Promise.all([
      ctx.db.invoice.aggregate({
        where: { schoolId: ctx.schoolId },
        _sum: { amount: true },
      }),
      ctx.db.invoice.aggregate({
        where: { schoolId: ctx.schoolId, status: 'PAID' },
        _sum: { paidAmount: true },
      }),
      ctx.db.invoice.count({ where: { schoolId: ctx.schoolId, status: 'OVERDUE' } }),
      ctx.db.invoice.count({ where: { schoolId: ctx.schoolId, status: 'PENDING' } }),
      ctx.db.payment.findMany({
        where: { schoolId: ctx.schoolId, status: 'PAID' },
        orderBy: { paidAt: 'desc' },
        take: 5,
        include: { invoice: { include: { student: { select: { name: true } } } } },
      }),
    ])

    const totalAmount = total._sum.amount ?? 0
    const collectedAmount = collected._sum.paidAmount ?? 0

    return {
      totalInvoiced: totalAmount,
      totalCollected: collectedAmount,
      totalOutstanding: totalAmount - collectedAmount,
      collectionRate: totalAmount > 0 ? (collectedAmount / totalAmount) * 100 : 0,
      overdueCount,
      pendingCount,
      recentPayments,
    }
  }),

  getInvoices: withFinanceAdmin
    .input(
      z.object({
        status: z.enum(['PENDING', 'PAID', 'PARTIAL', 'OVERDUE', 'CANCELLED']).optional(),
        classId: z.string().cuid().optional(),
        month: z.number().int().min(1).max(12).optional(),
        year: z.number().int().optional(),
        search: z.string().optional(),
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(100).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const where = {
        schoolId: ctx.schoolId,
        ...(input.status ? { status: input.status } : {}),
        ...(input.month ? { month: input.month } : {}),
        ...(input.year ? { academicYear: { contains: String(input.year) } } : {}),
        ...(input.classId ? { student: { classId: input.classId } } : {}),
        ...(input.search
          ? { student: { name: { contains: input.search, mode: 'insensitive' as const } } }
          : {}),
      }

      const [items, total] = await Promise.all([
        ctx.db.invoice.findMany({
          where,
          include: {
            student: {
              select: { name: true, nis: true, class: { select: { name: true } } },
            },
          },
          orderBy: { dueDate: 'asc' },
          skip: (input.page - 1) * input.limit,
          take: input.limit,
        }),
        ctx.db.invoice.count({ where }),
      ])

      return { items, total, page: input.page, limit: input.limit }
    }),

  createInvoice: withFinanceAdmin
    .input(
      z.object({
        studentId: z.string().cuid(),
        title: z.string().min(1),
        description: z.string().optional(),
        amount: z.number().int().positive(),
        dueDate: z.string().datetime(),
        academicYear: z.string(),
        month: z.number().int().min(1).max(12).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const student = await ctx.db.student.findUnique({
        where: { id: input.studentId, schoolId: ctx.schoolId },
      })
      if (!student) throw new TRPCError({ code: 'NOT_FOUND', message: 'Siswa tidak ditemukan' })

      return ctx.db.invoice.create({
        data: {
          schoolId: ctx.schoolId!,
          studentId: input.studentId,
          title: input.title,
          description: input.description,
          amount: input.amount,
          dueDate: new Date(input.dueDate),
          academicYear: input.academicYear,
          month: input.month,
          status: 'PENDING',
        },
      })
    }),

  createBulkInvoices: withFinanceAdmin
    .input(
      z.object({
        classId: z.string().cuid().optional(),
        title: z.string().min(1),
        description: z.string().optional(),
        amount: z.number().int().positive(),
        dueDate: z.string().datetime(),
        academicYear: z.string(),
        month: z.number().int().min(1).max(12).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const students = await ctx.db.student.findMany({
        where: {
          schoolId: ctx.schoolId,
          isActive: true,
          ...(input.classId ? { classId: input.classId } : {}),
        },
        select: { id: true },
      })

      if (students.length === 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Tidak ada siswa aktif di kelas ini' })
      }

      const result = await ctx.db.invoice.createMany({
        data: students.map((s: { id: string }) => ({
          schoolId: ctx.schoolId!,
          studentId: s.id,
          title: input.title,
          description: input.description,
          amount: input.amount,
          dueDate: new Date(input.dueDate),
          academicYear: input.academicYear,
          month: input.month,
          status: 'PENDING' as const,
        })),
        skipDuplicates: true,
      })

      return { created: result.count, total: students.length }
    }),

  getClasses: withFinanceAdmin.query(async ({ ctx }) => {
    return ctx.db.schoolClass.findMany({
      where: { schoolId: ctx.schoolId, academicYear: { isActive: true } },
      select: { id: true, name: true, grade: true },
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
    })
  }),

  markPaid: withFinanceAdmin
    .input(
      z.object({
        invoiceId: z.string().cuid(),
        amount: z.number().int().positive().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findUnique({
        where: { id: input.invoiceId, schoolId: ctx.schoolId },
      })
      if (!invoice) throw new TRPCError({ code: 'NOT_FOUND', message: 'Invoice tidak ditemukan' })
      if (invoice.status === 'PAID') throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invoice sudah lunas' })

      const remaining = invoice.amount - invoice.paidAmount
      const amount = input.amount ?? remaining
      if (amount > remaining) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Jumlah melebihi sisa tagihan' })
      }

      const newPaid = invoice.paidAmount + amount
      const newStatus = newPaid >= invoice.amount ? 'PAID' : 'PARTIAL'

      await ctx.db.$transaction([
        ctx.db.payment.create({
          data: {
            schoolId: ctx.schoolId!,
            invoiceId: input.invoiceId,
            amount,
            method: 'MANUAL',
            status: 'PAID',
            idempotencyKey: `manual-${input.invoiceId}-${Date.now()}`,
            paidAt: new Date(),
          },
        }),
        ctx.db.invoice.update({
          where: { id: input.invoiceId },
          data: { paidAmount: newPaid, status: newStatus },
        }),
      ])

      return { success: true, status: newStatus, paidAmount: newPaid }
    }),
})
