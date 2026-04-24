export type PaymentStatus = 'PENDING' | 'PAID' | 'PARTIAL' | 'OVERDUE' | 'CANCELLED'
export type PaymentMethod = 'VA_BCA' | 'VA_MANDIRI' | 'VA_BNI' | 'VA_BRI' | 'QRIS' | 'GOPAY' | 'OVO' | 'DANA'

export interface Invoice {
  id: string
  schoolId: string
  studentId: string
  title: string
  description?: string
  amount: number
  paidAmount: number
  status: PaymentStatus
  dueDate: Date
  paidAt?: Date
  academicYear: string
  month?: number
  createdAt: Date
}

export interface Payment {
  id: string
  schoolId: string
  invoiceId: string
  studentId: string
  amount: number
  method: PaymentMethod
  gatewayRef: string
  idempotencyKey: string
  status: 'PENDING' | 'SUCCESS' | 'FAILED'
  paidAt?: Date
  receiptUrl?: string
  createdAt: Date
}

export interface FinanceSummary {
  totalInvoiced: number
  totalCollected: number
  totalOutstanding: number
  paidCount: number
  overdueCount: number
  collectionRate: number
}
