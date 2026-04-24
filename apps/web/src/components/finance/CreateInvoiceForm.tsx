'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/lib/trpc-client'
import { cn } from '@sekolahq/ui-web'

interface SchoolClass {
  id: string
  name: string
  grade: number
}

interface Props {
  classes: SchoolClass[]
  defaultAcademicYear: string
}

type Mode = 'bulk' | 'single'

const MONTHS = [
  'Januari','Februari','Maret','April','Mei','Juni',
  'Juli','Agustus','September','Oktober','November','Desember',
]

const SPP_PRESET = 750_000

export function CreateInvoiceForm({ classes, defaultAcademicYear }: Props): React.JSX.Element {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('bulk')

  const [title, setTitle] = useState('SPP')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState(String(SPP_PRESET))
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date()
    d.setDate(10)
    if (d < new Date()) d.setMonth(d.getMonth() + 1)
    return d.toISOString().split('T')[0]!
  })
  const [academicYear, setAcademicYear] = useState(defaultAcademicYear)
  const [month, setMonth] = useState<string>(String(new Date().getMonth() + 1))
  const [classId, setClassId] = useState<string>(classes[0]?.id ?? '')

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const bulkMutation = trpc.finance.createBulkInvoices.useMutation({
    onSuccess: (data) => {
      setSuccess(`${data.created} tagihan berhasil dibuat dari ${data.total} siswa`)
    },
    onError: (err) => setError(err.message),
  })

  const singleMutation = trpc.finance.createInvoice.useMutation({
    onSuccess: () => {
      setSuccess('Tagihan berhasil dibuat')
    },
    onError: (err) => setError(err.message),
  })

  const isPending = bulkMutation.isPending || singleMutation.isPending

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const amountInt = parseInt(amount.replace(/\D/g, ''), 10)
    if (!amountInt || amountInt <= 0) { setError('Jumlah tidak valid'); return }
    if (!dueDate) { setError('Tanggal jatuh tempo harus diisi'); return }

    const dueDateISO = new Date(dueDate + 'T23:59:59').toISOString()
    const monthInt = month ? parseInt(month, 10) : undefined

    if (mode === 'bulk') {
      bulkMutation.mutate({
        classId: classId || undefined,
        title,
        description: description || undefined,
        amount: amountInt,
        dueDate: dueDateISO,
        academicYear,
        month: monthInt,
      })
    } else {
      setError('Mode tagihan individual memerlukan input NIS siswa — fitur segera hadir')
    }
  }

  if (success) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div>
          <p className="font-semibold">{success}</p>
          <p className="text-sm text-muted-foreground mt-1">Tagihan sudah tersedia di dashboard orang tua</p>
        </div>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => { setSuccess(null); setError(null) }}
            className="px-4 py-2 text-sm border rounded-lg hover:bg-muted transition-colors"
          >
            Buat Lagi
          </button>
          <button
            onClick={() => router.push('/admin/finance')}
            className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Ke Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Mode toggle */}
      <div className="flex rounded-xl border bg-muted/40 p-1 gap-1">
        {(['bulk', 'single'] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              'flex-1 rounded-lg py-2 text-sm font-medium transition-colors',
              mode === m ? 'bg-white shadow-sm text-foreground' : 'text-muted-foreground'
            )}
          >
            {m === 'bulk' ? 'Per Kelas (Serentak)' : 'Individual'}
          </button>
        ))}
      </div>

      {/* Class selector (bulk only) */}
      {mode === 'bulk' && (
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Kelas</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 bg-white"
          >
            <option value="">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>Kelas {c.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Title */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Judul Tagihan</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="SPP Januari 2025"
          required
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>

      {/* Month + Amount in grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Bulan</label>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 bg-white"
          >
            <option value="">— Pilih —</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={String(i + 1)}>{m}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Jumlah (Rp)</label>
          <input
            type="text"
            inputMode="numeric"
            value={Number(amount.replace(/\D/g, '') || 0).toLocaleString('id-ID')}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
            required
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>

      {/* Due date */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Jatuh Tempo</label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          required
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 bg-white"
        />
      </div>

      {/* Academic year */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Tahun Ajaran</label>
        <input
          type="text"
          value={academicYear}
          onChange={(e) => setAcademicYear(e.target.value)}
          placeholder="2024/2025"
          required
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-muted-foreground">Keterangan (opsional)</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="Catatan tambahan..."
          className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
        />
      </div>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-primary text-white rounded-xl py-3 font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isPending
          ? 'Membuat tagihan...'
          : mode === 'bulk'
            ? `Buat Tagihan${classId ? ' untuk Kelas Ini' : ' untuk Semua Siswa'}`
            : 'Buat Tagihan'}
      </button>
    </form>
  )
}
