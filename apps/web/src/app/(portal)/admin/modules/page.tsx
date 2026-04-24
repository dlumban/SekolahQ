import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { MODULE_IDS, ALWAYS_ACTIVE_MODULES } from '@sekolahq/constants'
import { ModuleToggleList } from '@/components/admin/ModuleToggleList'

const MODULE_META: Record<string, { label: string; description: string }> = {
  attendance: {
    label: 'Absensi',
    description: 'Pencatatan kehadiran siswa per kelas oleh guru',
  },
  finance: {
    label: 'Keuangan',
    description: 'Tagihan SPP, pembayaran, dan laporan keuangan',
  },
  communication: {
    label: 'Komunikasi',
    description: 'Chat antara guru, orang tua, dan administrasi',
  },
  education: {
    label: 'Pendidikan',
    description: 'Tugas, materi, dan kalender akademik',
  },
  ai: {
    label: 'AI Assistant',
    description: 'Rekomendasi dan analitik berbasis AI (memerlukan modul Pendidikan)',
  },
}

export default async function AdminModulesPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const configs = await db.schoolModuleConfig.findMany({
    where: { schoolId: user.schoolId },
    select: { moduleId: true, isActive: true },
  })

  const activeSet = new Set(configs.filter((c) => c.isActive).map((c) => c.moduleId))

  const modules = Object.entries(MODULE_META).map(([id, meta]) => ({
    id,
    ...meta,
    isActive: activeSet.has(id),
    isAlwaysOn: ALWAYS_ACTIVE_MODULES.includes(id as never),
  }))

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold">Pengaturan Modul</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Aktifkan atau nonaktifkan fitur sesuai kebutuhan sekolah
        </p>
      </div>

      <ModuleToggleList modules={modules} />
    </div>
  )
}
