'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/lib/trpc-client'
import { cn } from '@sekolahq/ui-web'
import { useOfflineQueue } from '@/lib/offline-queue'
import type { AttendanceStatus } from '@sekolahq/types'

interface Student {
  id: string
  name: string
  nis: string
}

interface AttendanceFormProps {
  classId: string
  className: string
  academicYear: string
  teacherId: string
  date: string
  students: Student[]
  existingRecords: Record<string, string>
}

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; color: string }[] = [
  { value: 'HADIR', label: 'H', color: 'bg-green-500 text-white hover:bg-green-600' },
  { value: 'SAKIT', label: 'S', color: 'bg-blue-500 text-white hover:bg-blue-600' },
  { value: 'IZIN', label: 'I', color: 'bg-yellow-500 text-white hover:bg-yellow-600' },
  { value: 'ALPHA', label: 'A', color: 'bg-red-500 text-white hover:bg-red-600' },
]

const STATUS_LABELS: Record<string, string> = {
  HADIR: 'Hadir',
  SAKIT: 'Sakit',
  IZIN: 'Izin',
  ALPHA: 'Alpha',
}

export function AttendanceForm({
  classId,
  className,
  academicYear,
  teacherId,
  date,
  students,
  existingRecords,
}: AttendanceFormProps): React.JSX.Element {
  const router = useRouter()
  const { enqueue } = useOfflineQueue()

  const [records, setRecords] = useState<Record<string, AttendanceStatus>>(() => {
    const init: Record<string, AttendanceStatus> = {}
    for (const s of students) {
      init[s.id] = (existingRecords[s.id] as AttendanceStatus) ?? 'HADIR'
    }
    return init
  })

  const [submitting, setSubmitting] = useState(false)
  const [saved, setSaved] = useState(false)
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    setIsOnline(navigator.onLine)
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const submitMutation = trpc.attendance.submit.useMutation()

  const setAll = useCallback((status: AttendanceStatus) => {
    setRecords((prev) => {
      const next = { ...prev }
      for (const s of students) next[s.id] = status
      return next
    })
  }, [students])

  const summary = {
    HADIR: students.filter((s) => records[s.id] === 'HADIR').length,
    SAKIT: students.filter((s) => records[s.id] === 'SAKIT').length,
    IZIN: students.filter((s) => records[s.id] === 'IZIN').length,
    ALPHA: students.filter((s) => records[s.id] === 'ALPHA').length,
  }

  async function handleSubmit() {
    setSubmitting(true)
    const now = new Date().toISOString()
    const payload = {
      classId,
      date,
      recordedAt: now,
      records: students.map((s) => ({
        studentId: s.id,
        status: records[s.id]!,
        notes: undefined,
      })),
    }

    if (!isOnline) {
      await enqueue({ type: 'attendance.submit', payload, teacherId })
      setSaved(true)
      setSubmitting(false)
      return
    }

    try {
      await submitMutation.mutateAsync(payload)
      setSaved(true)
    } catch {
      // fall back to queue on error
      await enqueue({ type: 'attendance.submit', payload, teacherId })
      setSaved(true)
    } finally {
      setSubmitting(false)
    }
  }

  if (saved) {
    return (
      <div className="p-4 md:p-6 flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
          <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div className="text-center">
          <p className="font-semibold text-lg">Absensi Tersimpan</p>
          <p className="text-sm text-muted-foreground mt-1">
            {isOnline ? 'Data telah dikirim ke server.' : 'Tersimpan offline — akan disinkronkan saat online.'}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setSaved(false)}
            className="px-4 py-2 text-sm border rounded-lg hover:bg-muted transition-colors"
          >
            Edit Lagi
          </button>
          <button
            onClick={() => router.push('/teacher/attendance')}
            className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Selesai
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">Kelas {className}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{academicYear} · {date}</p>
        </div>
        {!isOnline && (
          <span className="inline-flex items-center gap-1.5 text-xs bg-orange-100 text-orange-700 px-2.5 py-1 rounded-full font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
            Offline
          </span>
        )}
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-4 gap-2 rounded-xl border bg-white p-3">
        {Object.entries(summary).map(([status, count]) => (
          <div key={status} className="text-center">
            <p className="text-xl font-bold">{count}</p>
            <p className="text-xs text-muted-foreground">{STATUS_LABELS[status]}</p>
          </div>
        ))}
      </div>

      {/* Bulk actions */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Tandai semua:</span>
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setAll(opt.value)}
            className={cn('text-xs px-3 py-1 rounded-full font-medium transition-colors', opt.color)}
          >
            {STATUS_LABELS[opt.value]}
          </button>
        ))}
      </div>

      {/* Student list */}
      <div className="rounded-xl border bg-white overflow-hidden">
        {students.map((student, idx) => (
          <div
            key={student.id}
            className={cn(
              'flex items-center gap-3 px-4 py-3',
              idx < students.length - 1 && 'border-b'
            )}
          >
            <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground shrink-0">
              {idx + 1}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{student.name}</p>
              <p className="text-xs text-muted-foreground">{student.nis}</p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = records[student.id] === opt.value
                return (
                  <button
                    key={opt.value}
                    onClick={() =>
                      setRecords((prev) => ({ ...prev, [student.id]: opt.value }))
                    }
                    className={cn(
                      'w-9 h-9 rounded-lg text-sm font-bold transition-all',
                      isSelected
                        ? opt.color + ' scale-105 shadow-sm'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    )}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Submit */}
      <div className="sticky bottom-20 md:bottom-4 pt-2">
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full bg-primary text-white rounded-xl py-3.5 font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-lg"
        >
          {submitting
            ? 'Menyimpan...'
            : isOnline
              ? `Simpan Absensi (${students.length} siswa)`
              : `Simpan Offline (${students.length} siswa)`}
        </button>
      </div>
    </div>
  )
}
