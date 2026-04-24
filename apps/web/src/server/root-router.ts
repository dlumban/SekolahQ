import { router } from './trpc'
import { kernelRouter } from '@/modules/kernel/router'
import { attendanceRouter } from '@/modules/attendance/router'
import { financeRouter } from '@/modules/finance/router'
import { adminRouter } from '@/modules/admin/router'
import { announcementsRouter } from '@/modules/announcements/router'

export const appRouter = router({
  kernel: kernelRouter,
  attendance: attendanceRouter,
  finance: financeRouter,
  admin: adminRouter,
  announcements: announcementsRouter,
})

export type AppRouter = typeof appRouter
