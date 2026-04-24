import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'

const ROLE_LABEL: Record<string, string> = {
  GURU: 'Guru',
  WALI_KELAS: 'Wali Kelas',
  GURU_BK: 'Guru BK',
  KEPALA_SEKOLAH: 'Kepala Sekolah',
  TATA_USAHA: 'Tata Usaha',
}

export default async function AdminTeachersPage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const teachers = await db.teacher.findMany({
    where: { schoolId: user.schoolId, isActive: true },
    include: { user: { select: { name: true, phone: true, role: true } } },
    orderBy: { user: { name: 'asc' } },
  })

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Data Guru</h1>
        <Link
          href="/admin/teachers/new"
          className="text-sm font-medium bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          + Tambah Guru
        </Link>
      </div>

      <p className="text-sm text-muted-foreground">{teachers.length} guru aktif</p>

      {/* Desktop table */}
      <div className="hidden md:block rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nama</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">No. HP</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Jabatan</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">NIP</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {teachers.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-8 text-muted-foreground">
                  Belum ada data guru
                </td>
              </tr>
            ) : (
              teachers.map((t) => (
                <tr key={t.id} className="bg-white hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{t.user.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t.user.phone}</td>
                  <td className="px-4 py-3">{ROLE_LABEL[t.user.role] ?? t.user.role}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t.nip ?? '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/teachers/${t.id}`} className="text-primary text-xs hover:underline">
                      Edit
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile list */}
      <div className="md:hidden space-y-2">
        {teachers.map((t) => (
          <div key={t.id} className="rounded-xl border bg-white px-4 py-3">
            <p className="font-medium text-sm">{t.user.name}</p>
            <p className="text-xs text-muted-foreground">
              {ROLE_LABEL[t.user.role] ?? t.user.role} · {t.user.phone}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
