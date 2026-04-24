import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'

export default async function AdminDashboardPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { role?: string; schoolId?: string }
  const { role, schoolId } = user

  if (!schoolId) redirect('/login')

  const activeYear = await db.academicYear.findFirst({ where: { schoolId, isActive: true } })
  if (!activeYear && (role === 'KEPALA_SEKOLAH' || role === 'TATA_USAHA')) redirect('/onboarding')

  const [studentCount, teacherCount, activeModuleCount] = await Promise.all([
    db.student.count({ where: { schoolId, isActive: true } }),
    db.teacher.count({ where: { schoolId, isActive: true } }),
    db.schoolModuleConfig.count({ where: { schoolId, isActive: true } }),
  ])

  const roleLabel =
    role === 'KEPALA_SEKOLAH'
      ? 'Kepala Sekolah'
      : role === 'TATA_USAHA'
        ? 'Tata Usaha'
        : 'Staff Keuangan'

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Dashboard Admin</h1>
        <p className="text-muted-foreground text-sm mt-1">{roleLabel}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total Siswa Aktif" value={studentCount} />
        <StatCard label="Total Guru Aktif" value={teacherCount} />
        <StatCard label="Modul Aktif" value={activeModuleCount} />
      </div>

      <section>
        <h2 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
          Manajemen
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <AdminLink title="Keuangan" href="/admin/finance" />
          <AdminLink title="Absensi" href="/admin/attendance" />
          <AdminLink title="Data Siswa" href="/admin/students" />
          <AdminLink title="Data Guru" href="/admin/teachers" />
          <AdminLink title="Pengaturan Modul" href="/admin/modules" />
          <AdminLink title="Pengumuman" href="/admin/announcements" />
        </div>
      </section>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm">
      <p className="text-2xl font-bold">{value.toLocaleString('id-ID')}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  )
}

function AdminLink({ title, href }: { title: string; href: string }) {
  return (
    <a
      href={href}
      className="flex items-center justify-between rounded-xl border bg-white px-4 py-3 text-sm font-medium shadow-sm hover:shadow-md transition-shadow"
    >
      {title}
      <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </a>
  )
}
