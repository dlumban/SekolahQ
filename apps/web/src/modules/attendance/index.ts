import { MODULE_IDS, ROLES } from '@sekolahq/constants'
import type { SekolahQModule } from '../_registry/types'

export const attendanceModule: SekolahQModule = {
  id: MODULE_IDS.ATTENDANCE,
  version: '1.0.0',
  displayName: 'Presensi Digital',
  description: 'Absensi siswa + notifikasi real-time ke orang tua',
  icon: 'clipboard-check',
  dependencies: [MODULE_IDS.KERNEL],
  alwaysActive: false,
  navItems: [
    {
      label: 'Absensi',
      href: '/teacher/attendance',
      icon: 'clipboard-check',
      roles: [ROLES.GURU, ROLES.WALI_KELAS],
    },
    {
      label: 'Absensi',
      href: '/parent/attendance',
      icon: 'calendar',
      roles: [ROLES.ORANG_TUA],
    },
    {
      label: 'Absensi',
      href: '/admin/attendance',
      icon: 'clipboard-check',
      roles: [ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA],
    },
  ],
  routes: [
    { path: '/teacher/attendance', roles: [ROLES.GURU, ROLES.WALI_KELAS, ROLES.KEPALA_SEKOLAH] },
    { path: '/parent/attendance', roles: [ROLES.ORANG_TUA] },
    { path: '/admin/attendance', roles: [ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA] },
  ],
  async onEnable(schoolId) {
    // Provision default attendance config for school
    console.warn(`[Attendance] Module enabled for school ${schoolId}`)
  },
  async onDisable(schoolId) {
    console.warn(`[Attendance] Module disabled for school ${schoolId} — data preserved`)
  },
}
