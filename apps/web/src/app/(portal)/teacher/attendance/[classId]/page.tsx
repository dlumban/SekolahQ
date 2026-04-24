import { auth } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { db } from '@/server/db'
import { AttendanceForm } from '@/components/attendance/AttendanceForm'

interface Props {
  params: Promise<{ classId: string }>
}

export default async function AttendanceInputPage({ params }: Props): Promise<React.JSX.Element> {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user as { id?: string; schoolId?: string }
  if (!user.schoolId || !user.id) redirect('/login')

  const { classId } = await params

  const [schoolClass, students, existingRecords] = await Promise.all([
    db.schoolClass.findUnique({
      where: { id: classId, schoolId: user.schoolId },
      include: { academicYear: { select: { year: true, semester: true } } },
    }),
    db.student.findMany({
      where: { classId, schoolId: user.schoolId, isActive: true },
      orderBy: { name: 'asc' },
    }),
    db.attendanceRecord.findMany({
      where: {
        classId,
        schoolId: user.schoolId,
        date: new Date(new Date().toDateString()), // today, time-zeroed
      },
    }),
  ])

  if (!schoolClass) notFound()

  const todayStr = new Date().toISOString().split('T')[0]!

  const existingMap = Object.fromEntries(
    existingRecords.map((r: { studentId: string; status: string }) => [r.studentId, r.status])
  )

  return (
    <AttendanceForm
      classId={classId}
      className={schoolClass.name}
      academicYear={`${schoolClass.academicYear.year} Sem ${schoolClass.academicYear.semester}`}
      teacherId={user.id}
      date={todayStr}
      students={students.map((s: { id: string; name: string; nis: string }) => ({
        id: s.id,
        name: s.name,
        nis: s.nis,
      }))}
      existingRecords={existingMap}
    />
  )
}
