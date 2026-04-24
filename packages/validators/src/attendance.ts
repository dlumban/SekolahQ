import { z } from 'zod'

export const AttendanceStatusSchema = z.enum(['HADIR', 'SAKIT', 'IZIN', 'ALPHA'])

export const AttendanceRecordInputSchema = z.object({
  studentId: z.string().cuid(),
  status: AttendanceStatusSchema,
  notes: z.string().max(500).optional(),
})

export const SubmitAttendanceSchema = z.object({
  classId: z.string().cuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal: YYYY-MM-DD'),
  records: z.array(AttendanceRecordInputSchema).min(1),
  recordedAt: z.string().datetime(),
})

export const OfflineAttendanceQueueSchema = z.object({
  localId: z.string(),
  classId: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  records: z.array(AttendanceRecordInputSchema),
  recordedAt: z.string().datetime(),
})

export type SubmitAttendanceInput = z.infer<typeof SubmitAttendanceSchema>
export type AttendanceRecordInput = z.infer<typeof AttendanceRecordInputSchema>
