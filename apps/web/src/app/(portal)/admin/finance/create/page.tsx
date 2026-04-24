import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { db } from '@/server/db'
import { CreateInvoiceForm } from '@/components/finance/CreateInvoiceForm'

export default async function CreateInvoicePage(): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { schoolId?: string; role?: string }
  if (!user.schoolId) redirect('/login')

  const allowed = ['KEPALA_SEKOLAH', 'TATA_USAHA', 'FINANCE_STAFF']
  if (!user.role || !allowed.includes(user.role)) redirect('/admin/finance')

  const [classes, academicYear] = await Promise.all([
    db.schoolClass.findMany({
      where: { schoolId: user.schoolId, academicYear: { isActive: true } },
      select: { id: true, name: true, grade: true },
      orderBy: [{ grade: 'asc' }, { name: 'asc' }],
    }),
    db.academicYear.findFirst({
      where: { schoolId: user.schoolId, isActive: true },
      select: { year: true, semester: true },
    }),
  ])

  return (
    <div className="p-4 md:p-6 max-w-xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Buat Tagihan</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Tagihan individual atau serentak untuk seluruh kelas
        </p>
      </div>
      <CreateInvoiceForm
        classes={classes.map((c: { id: string; name: string; grade: number }) => ({
          id: c.id,
          name: c.name,
          grade: c.grade,
        }))}
        defaultAcademicYear={academicYear?.year ?? '2024/2025'}
      />
    </div>
  )
}
