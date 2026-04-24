'use client'

import { useState } from 'react'
import { cn } from '@sekolahq/ui-web'

interface DayRecord {
  date: string   // YYYY-MM-DD
  status: string
}

interface AttendanceCalendarProps {
  studentName: string
  className: string
  month: number
  year: number
  records: DayRecord[]
}

const STATUS_COLOR: Record<string, string> = {
  HADIR: 'bg-green-500 text-white',
  SAKIT: 'bg-blue-500 text-white',
  IZIN:  'bg-yellow-400 text-white',
  ALPHA: 'bg-red-500 text-white',
}

const STATUS_LABEL: Record<string, string> = {
  HADIR: 'H', SAKIT: 'S', IZIN: 'I', ALPHA: 'A',
}

const MONTH_NAMES = [
  'Januari','Februari','Maret','April','Mei','Juni',
  'Juli','Agustus','September','Oktober','November','Desember',
]

const DAY_NAMES = ['Min','Sen','Sel','Rab','Kam','Jum','Sab']

export function AttendanceCalendar({
  studentName,
  className,
  month,
  year,
  records,
}: AttendanceCalendarProps): React.JSX.Element {
  const [currentMonth, setCurrentMonth] = useState(month)
  const [currentYear, setCurrentYear] = useState(year)

  const recordMap = Object.fromEntries(records.map((r) => [r.date, r.status]))

  const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay()
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate()

  const summary = { HADIR: 0, SAKIT: 0, IZIN: 0, ALPHA: 0 }
  for (const r of records) {
    const s = r.status as keyof typeof summary
    if (s in summary) summary[s]++
  }

  function prevMonth() {
    if (currentMonth === 1) { setCurrentMonth(12); setCurrentYear((y) => y - 1) }
    else setCurrentMonth((m) => m - 1)
  }

  function nextMonth() {
    const now = new Date()
    if (currentYear > now.getFullYear() || (currentYear === now.getFullYear() && currentMonth >= now.getMonth() + 1)) return
    if (currentMonth === 12) { setCurrentMonth(1); setCurrentYear((y) => y + 1) }
    else setCurrentMonth((m) => m + 1)
  }

  const cells: (number | null)[] = [
    ...Array<null>(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  return (
    <div className="rounded-xl border bg-white overflow-hidden">
      {/* Student header */}
      <div className="px-4 py-3 border-b flex items-center justify-between">
        <div>
          <p className="font-semibold">{studentName}</p>
          <p className="text-xs text-muted-foreground">Kelas {className}</p>
        </div>
        <div className="flex gap-3 text-center">
          {(['HADIR','SAKIT','IZIN','ALPHA'] as const).map((s) => (
            <div key={s}>
              <p className="text-sm font-bold">{summary[s]}</p>
              <p className="text-xs text-muted-foreground">{STATUS_LABEL[s]}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Month navigation */}
      <div className="flex items-center justify-between px-4 py-2 border-b">
        <button onClick={prevMonth} className="p-1 hover:bg-muted rounded-lg transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <p className="text-sm font-medium">{MONTH_NAMES[currentMonth - 1]} {currentYear}</p>
        <button onClick={nextMonth} className="p-1 hover:bg-muted rounded-lg transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Calendar grid */}
      <div className="p-3">
        <div className="grid grid-cols-7 mb-1">
          {DAY_NAMES.map((d) => (
            <div key={d} className="text-center text-xs text-muted-foreground py-1 font-medium">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (day === null) return <div key={`empty-${i}`} />
            const dateStr = `${currentYear}-${String(currentMonth).padStart(2,'0')}-${String(day).padStart(2,'0')}`
            const status = recordMap[dateStr]
            const isToday =
              dateStr === new Date().toISOString().split('T')[0]
            const isWeekend = new Date(currentYear, currentMonth - 1, day).getDay() % 6 === 0

            return (
              <div
                key={day}
                className={cn(
                  'aspect-square flex items-center justify-center rounded-lg text-xs font-semibold',
                  status
                    ? STATUS_COLOR[status]
                    : isWeekend
                      ? 'text-muted-foreground/40'
                      : 'text-foreground',
                  isToday && !status && 'ring-2 ring-primary ring-offset-1',
                )}
                title={status ? `${day}: ${status}` : undefined}
              >
                {day}
              </div>
            )
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-3 px-4 py-2 border-t flex-wrap">
        {(['HADIR','SAKIT','IZIN','ALPHA'] as const).map((s) => (
          <div key={s} className="flex items-center gap-1.5">
            <div className={cn('w-3 h-3 rounded', STATUS_COLOR[s])} />
            <span className="text-xs text-muted-foreground">{s.charAt(0) + s.slice(1).toLowerCase()}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
