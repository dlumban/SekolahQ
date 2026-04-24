'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/trpc-client'

type SchoolClass = { id: string; name: string; grade: number }

export function AddStudentForm({ classes }: { classes: SchoolClass[] }): React.JSX.Element {
  const router = useRouter()
  const [form, setForm] = useState({
    nis: '',
    nisn: '',
    name: '',
    classId: classes[0]?.id ?? '',
    parentName: '',
    parentPhone: '',
  })
  const [error, setError] = useState('')

  const create = api.admin.createStudent.useMutation({
    onSuccess: () => router.push('/admin/students'),
    onError: (e) => setError(e.message),
  })

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    create.mutate({
      nis: form.nis,
      nisn: form.nisn || undefined,
      name: form.name,
      classId: form.classId,
      parentName: form.parentName || undefined,
      parentPhone: form.parentPhone ? `+62${form.parentPhone}` : undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Nama Lengkap *">
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="input"
          placeholder="Nama siswa"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="NIS *">
          <input
            required
            value={form.nis}
            onChange={(e) => setForm({ ...form, nis: e.target.value })}
            className="input"
            placeholder="Nomor Induk Siswa"
          />
        </Field>
        <Field label="NISN">
          <input
            value={form.nisn}
            onChange={(e) => setForm({ ...form, nisn: e.target.value })}
            className="input"
            placeholder="Opsional"
          />
        </Field>
      </div>

      <Field label="Kelas *">
        <select
          required
          value={form.classId}
          onChange={(e) => setForm({ ...form, classId: e.target.value })}
          className="input"
        >
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <div className="rounded-xl border p-4 space-y-3 bg-muted/30">
        <p className="text-sm font-medium">Orang Tua / Wali (opsional)</p>
        <Field label="Nama Orang Tua">
          <input
            value={form.parentName}
            onChange={(e) => setForm({ ...form, parentName: e.target.value })}
            className="input"
            placeholder="Nama lengkap"
          />
        </Field>
        <Field label="Nomor WhatsApp Orang Tua">
          <div className="flex">
            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 bg-muted text-muted-foreground text-sm">
              +62
            </span>
            <input
              value={form.parentPhone}
              onChange={(e) => setForm({ ...form, parentPhone: e.target.value.replace(/\D/g, '') })}
              className="flex-1 rounded-r-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="8123456789"
            />
          </div>
        </Field>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={create.isPending}
        className="w-full bg-primary text-white rounded-lg py-2.5 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
      >
        {create.isPending ? 'Menyimpan...' : 'Simpan Siswa'}
      </button>
    </form>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      {children}
    </div>
  )
}
