import type { ModuleId } from '@sekolahq/constants'

export interface School {
  id: string
  npsn?: string
  name: string
  address: string
  level: 'SD' | 'SMP' | 'SMA' | 'SMK'
  logoUrl?: string
  accreditation?: 'A' | 'B' | 'C'
  activeModules: ModuleId[]
  subscriptionTier: 'starter' | 'reguler' | 'pro' | 'enterprise'
  isActive: boolean
  createdAt: Date
}

export interface SchoolClass {
  id: string
  schoolId: string
  name: string
  grade: number
  academicYear: string
  homeroomTeacherId?: string
  studentCount: number
}

export interface AcademicYear {
  id: string
  schoolId: string
  year: string
  semester: 1 | 2
  isActive: boolean
  startDate: Date
  endDate: Date
}

export interface SchoolModuleConfig {
  schoolId: string
  moduleId: ModuleId
  isActive: boolean
  config: Record<string, unknown>
  enabledAt?: Date
  disabledAt?: Date
}
