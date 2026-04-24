export type AttendanceStatus = 'HADIR' | 'SAKIT' | 'IZIN' | 'ALPHA'

export interface AttendanceRecord {
  id: string
  schoolId: string
  studentId: string
  classId: string
  date: string
  status: AttendanceStatus
  notes?: string
  recordedBy: string
  recordedAt: Date
  syncedAt?: Date
  isConflict: boolean
}

export interface AttendanceSummary {
  studentId: string
  month: number
  year: number
  hadir: number
  sakit: number
  izin: number
  alpha: number
  total: number
  percentage: number
}

export interface OfflineAttendanceQueue {
  localId: string
  classId: string
  date: string
  records: Array<{
    studentId: string
    status: AttendanceStatus
    notes?: string
  }>
  recordedAt: string
  synced: boolean
}
