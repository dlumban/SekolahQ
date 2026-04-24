import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import Link from 'next/link'

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ classId: string }>
}): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')
  const user = session.user as { schoolId?: string }
  if (!user.schoolId) redirect('/login')

  const { classId } = await params

  const schoolClass = await db.schoolClass.findUnique({
    where: { id: classId, schoolId: user.schoolId },
    include: {
      students: {
        where: { isActive: true },
        include: { parent: { select: { name: true, phone: true } } },
        orderBy: { name: 'asc' },
      },
    },
  })

  if (!schoolClass) redirect('/admin/classes')

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <Link href="/admin/classes" className="text-sm text-muted-foreground hover:text-foreground">
          ← Daftar Kelas
        </Link>
        <div className="flex items-center justify-between mt-2">
          <h1 className="text-xl font-semibold">Kelas {schoolClass.name}</h1>
          <Link
            href={`/admin/students/new?classId=${classId}`}
            className="text-sm font-medium bg-primary text-white px-3 py-1.5 rounded-lg hover:bg-primary/90 transition-colors"
          >
            + Siswa
          </Link>
        </div>
        <p className="text-sm text-muted-foreground mt-0.5">
          {schoolClass.students.length} siswa aktif
        </p>
      </div>

      <div className="rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground w-8">#</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nama</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">NIS</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Orang Tua</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {schoolClass.students.map((s, i) => (
              <tr key={s.id} className="bg-white hover:bg-muted/30">
                <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                <td className="px-4 py-3 font-medium">
                  <Link href={`/admin/students/${s.id}`} className="hover:text-primary">
                    {s.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{s.nis}</td>
                <td className="px-4 py-3 text-muted-foreground text-xs hidden md:table-cell">
                  {s.parent ? (
                    <div>
                      <div>{s.parent.name}</div>
                      <div>{s.parent.phone}</div>
                    </div>
                  ) : (
                    <span className="italic">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
