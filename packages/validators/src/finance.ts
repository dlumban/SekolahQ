import { z } from 'zod'

export const PaymentMethodSchema = z.enum([
  'VA_BCA', 'VA_MANDIRI', 'VA_BNI', 'VA_BRI', 'QRIS', 'GOPAY', 'OVO', 'DANA',
])

export const CreateInvoiceSchema = z.object({
  studentId: z.string().cuid(),
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  amount: z.number().int().positive().max(100_000_000),
  dueDate: z.string().datetime(),
  month: z.number().int().min(1).max(12).optional(),
  academicYear: z.string().regex(/^\d{4}\/\d{4}$/),
})

export const InitiatePaymentSchema = z.object({
  invoiceId: z.string().cuid(),
  method: PaymentMethodSchema,
  amount: z.number().int().positive(),
})

export type CreateInvoiceInput = z.infer<typeof CreateInvoiceSchema>
export type InitiatePaymentInput = z.infer<typeof InitiatePaymentSchema>
