import { MODULE_IDS, ROLES } from '@sekolahq/constants'
import type { SekolahQModule } from '../_registry/types'

export const financeModule: SekolahQModule = {
  id: MODULE_IDS.FINANCE,
  version: '1.0.0',
  displayName: 'Pembayaran SPP',
  description: 'VA, QRIS, e-wallet, dashboard keuangan, reminder otomatis',
  icon: 'credit-card',
  dependencies: [MODULE_IDS.KERNEL],
  alwaysActive: false,
  navItems: [
    {
      label: 'SPP',
      href: '/parent/finance',
      icon: 'credit-card',
      roles: [ROLES.ORANG_TUA],
    },
    {
      label: 'Keuangan',
      href: '/admin/finance',
      icon: 'banknote',
      roles: [ROLES.TATA_USAHA, ROLES.FINANCE_STAFF, ROLES.KEPALA_SEKOLAH],
    },
  ],
  routes: [
    { path: '/parent/finance', roles: [ROLES.ORANG_TUA] },
    {
      path: '/admin/finance',
      roles: [ROLES.KEPALA_SEKOLAH, ROLES.TATA_USAHA, ROLES.FINANCE_STAFF],
    },
  ],
  async onEnable(schoolId) {
    console.warn(`[Finance] Module enabled for school ${schoolId}`)
  },
  async onDisable(schoolId) {
    console.warn(`[Finance] Module disabled for school ${schoolId} — financial data preserved`)
  },
}
