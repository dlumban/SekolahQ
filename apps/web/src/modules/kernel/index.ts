import { MODULE_IDS, ROLES } from '@sekolahq/constants'
import type { SekolahQModule } from '../_registry/types'

export const kernelModule: SekolahQModule = {
  id: MODULE_IDS.KERNEL,
  version: '1.0.0',
  displayName: 'Sistem Dasar',
  description: 'Auth, manajemen pengguna, notifikasi, dan audit log',
  icon: 'shield',
  dependencies: [],
  alwaysActive: true,
  navItems: [
    { label: 'Beranda', href: '/parent', icon: 'home', roles: [ROLES.ORANG_TUA] },
    { label: 'Pengumuman', href: '/parent/announcements', icon: 'megaphone', roles: [ROLES.ORANG_TUA] },
    { label: 'Beranda', href: '/teacher', icon: 'home', roles: [ROLES.GURU, ROLES.WALI_KELAS, ROLES.GURU_BK] },
    { label: 'Pengumuman', href: '/teacher/announcements', icon: 'megaphone', roles: [ROLES.GURU, ROLES.WALI_KELAS, ROLES.GURU_BK] },
    { label: 'Beranda', href: '/student', icon: 'home', roles: [ROLES.SISWA] },
    { label: 'Absensi', href: '/student/attendance', icon: 'clipboard-check', roles: [ROLES.SISWA] },
    { label: 'Pengumuman', href: '/student/announcements', icon: 'megaphone', roles: [ROLES.SISWA] },
    { label: 'Beranda', href: '/admin', icon: 'home', roles: [ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA] },
    { label: 'Siswa', href: '/admin/students', icon: 'users', roles: [ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA] },
    { label: 'Guru', href: '/admin/teachers', icon: 'user-tie', roles: [ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA] },
    { label: 'Kelas', href: '/admin/classes', icon: 'academic-cap', roles: [ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA] },
    { label: 'Pengumuman', href: '/admin/announcements', icon: 'megaphone', roles: [ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA] },
    { label: 'Modul', href: '/admin/modules', icon: 'puzzle', roles: [ROLES.KEPALA_SEKOLAH] },
  ],
  routes: [
    { path: '/login', roles: [] },
    { path: '/onboarding', roles: [ROLES.KEPALA_SEKOLAH] },
  ],
}
