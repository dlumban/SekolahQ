import type { Role } from '@sekolahq/constants'

export interface User {
  id: string
  phone: string
  name: string
  role: Role
  schoolId: string
  avatarUrl?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Session {
  user: {
    id: string
    name: string
    phone: string
    role: Role
    schoolId: string
  }
  expires: string
}

export interface Student {
  id: string
  schoolId: string
  nis: string
  nisn?: string
  name: string
  classId: string
  userId?: string
  parentUserId?: string
  isActive: boolean
}

export interface Teacher {
  id: string
  schoolId: string
  nip?: string
  name: string
  userId: string
  isHomeroom: boolean
  subjectIds: string[]
  classIds: string[]
}
