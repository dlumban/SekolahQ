import { ROLES, ADMIN_ROLES, TEACHER_ROLES, type Role } from '@sekolahq/constants'

export function isAdmin(role: Role): boolean {
  return ADMIN_ROLES.includes(role)
}

export function isTeacher(role: Role): boolean {
  return TEACHER_ROLES.includes(role)
}

export function isParent(role: Role): boolean {
  return role === ROLES.ORANG_TUA
}

export function isStudent(role: Role): boolean {
  return role === ROLES.SISWA
}

export function isSuperAdmin(role: Role): boolean {
  return role === ROLES.SUPER_ADMIN
}

export function canManageModules(role: Role): boolean {
  return role === ROLES.SUPER_ADMIN || role === ROLES.KEPALA_SEKOLAH
}

export function canInputAttendance(role: Role): boolean {
  return isAdmin(role) || isTeacher(role)
}

export function canViewFinance(role: Role): boolean {
  return isAdmin(role) || role === ROLES.FINANCE_STAFF
}

export function getRoleLabel(role: Role): string {
  const labels: Record<Role, string> = {
    SUPER_ADMIN: 'Super Admin',
    KEPALA_SEKOLAH: 'Kepala Sekolah',
    TATA_USAHA: 'Tata Usaha',
    FINANCE_STAFF: 'Staff Keuangan',
    GURU: 'Guru',
    WALI_KELAS: 'Wali Kelas',
    GURU_BK: 'Guru BK',
    SISWA: 'Siswa',
    ORANG_TUA: 'Orang Tua',
  }
  return labels[role]
}
