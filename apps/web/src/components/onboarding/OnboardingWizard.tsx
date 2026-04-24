'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/trpc-client'

type Step = 'academic-year' | 'first-class' | 'done'

export function OnboardingWizard({ schoolName }: { schoolName: string }): React.JSX.Element {
  const router = useRouter()
  const [step, setStep] = useState<Step>('academic-year')
  const [yearForm, setYearForm] = useState({ year: '2025/2026', semester: 1 })
  const [classForm, setClassForm] = useState({ name: '', grade: 7 })
  const [error, setError] = useState('')

  const createYear = api.admin.createAcademicYear.useMutation({
    onSuccess: () => { setStep('first-class'); setError('') },
    onError: (e) => setError(e.message),
  })

  const createClass = api.admin.createClass.useMutation({
    onSuccess: () => setStep('done'),
    onError: (e) => setError(e.message),
  })

  const STEPS = ['Tahun Ajaran', 'Kelas Pertama', 'Selesai']
  const stepIndex = step === 'academic-year' ? 0 : step === 'first-class' ? 1 : 2

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Selamat datang di SekolahQ</h1>
        <p className="text-muted-foreground mt-1">
          {schoolName ? `Sekolah: ${schoolName}` : 'Mari selesaikan pengaturan awal sekolah Anda.'}
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
              i < stepIndex ? 'bg-primary text-white' :
              i === stepIndex ? 'bg-primary text-white ring-4 ring-primary/20' :
              'bg-muted text-muted-foreground'
            }`}>
              {i < stepIndex ? '✓' : i + 1}
            </div>
            <span className={`text-sm ${i === stepIndex ? 'font-medium' : 'text-muted-foreground'}`}>
              {label}
            </span>
            {i < STEPS.length - 1 && <div className="w-8 h-px bg-muted mx-1" />}
          </div>
        ))}
      </div>

      <div className="rounded-2xl border bg-white p-6">
        {step === 'academic-year' && (
          <form
            onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
              e.preventDefault()
              setError('')
              createYear.mutate(yearForm)
            }}
            className="space-y-4"
          >
            <div>
              <h2 className="font-semibold text-lg">Tahun Ajaran Aktif</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Atur tahun ajaran yang sedang berjalan sekarang.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tahun Ajaran *</label>
              <input
                required
                value={yearForm.year}
                onChange={(e) => setYearForm({ ...yearForm, year: e.target.value })}
                className="input"
                placeholder="2025/2026"
              />
              <p className="text-xs text-muted-foreground">Format: 2025/2026</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Semester *</label>
              <select
                value={yearForm.semester}
                onChange={(e) => setYearForm({ ...yearForm, semester: parseInt(e.target.value) })}
                className="input"
              >
                <option value={1}>Semester 1 (Ganjil)</option>
                <option value={2}>Semester 2 (Genap)</option>
              </select>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={createYear.isPending}
              className="w-full bg-primary text-white rounded-xl py-3 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {createYear.isPending ? 'Menyimpan...' : 'Lanjut →'}
            </button>
          </form>
        )}

        {step === 'first-class' && (
          <form
            onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
              e.preventDefault()
              setError('')
              createClass.mutate(classForm)
            }}
            className="space-y-4"
          >
            <div>
              <h2 className="font-semibold text-lg">Buat Kelas Pertama</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Tambahkan kelas pertama. Anda dapat menambah lebih banyak kelas nanti.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Nama Kelas *</label>
              <input
                required
                value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                className="input"
                placeholder="cth. VII A"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tingkat *</label>
              <input
                required
                type="number"
                min={1}
                max={13}
                value={classForm.grade}
                onChange={(e) => setClassForm({ ...classForm, grade: parseInt(e.target.value) || 7 })}
                className="input"
              />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => { router.push('/admin'); router.refresh() }}
                className="flex-1 border rounded-xl py-3 text-sm font-semibold text-muted-foreground hover:bg-muted transition-colors"
              >
                Lewati
              </button>
              <button
                type="submit"
                disabled={createClass.isPending}
                className="flex-1 bg-primary text-white rounded-xl py-3 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {createClass.isPending ? 'Menyimpan...' : 'Selesai'}
              </button>
            </div>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center space-y-4 py-4">
            <div className="w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-3xl mx-auto">
              ✓
            </div>
            <div>
              <h2 className="font-semibold text-lg">Sekolah siap digunakan!</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Tahun ajaran dan kelas pertama berhasil dibuat. Mulai tambahkan siswa dan guru.
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => { router.push('/admin/students/new') }}
                className="flex-1 border rounded-xl py-3 text-sm font-semibold hover:bg-muted transition-colors"
              >
                + Tambah Siswa
              </button>
              <button
                onClick={() => { router.push('/admin'); router.refresh() }}
                className="flex-1 bg-primary text-white rounded-xl py-3 text-sm font-semibold hover:bg-primary/90 transition-colors"
              >
                Ke Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
