'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/trpc-client'

const ROLE_OPTIONS = [
  { value: 'GURU', label: 'Guru' },
  { value: 'WALI_KELAS', label: 'Wali Kelas' },
  { value: 'GURU_BK', label: 'Guru BK' },
]

type Props = {
  teacher: {
    id: string
    name: string
    phone: string
    nip: string
    role: 'GURU' | 'WALI_KELAS' | 'GURU_BK'
    isActive: boolean
  }
}

export function EditTeacherForm({ teacher }: Props): React.JSX.Element {
  const router = useRouter()
  const [form, setForm] = useState({
    name: teacher.name,
    nip: teacher.nip,
    role: teacher.role,
  })
  const [error, setError] = useState('')

  const update = api.admin.updateTeacher.useMutation({
    onSuccess: () => router.push('/admin/teachers'),
    onError: (e) => setError(e.message),
  })

  const toggle = api.admin.toggleTeacherActive.useMutation({
    onSuccess: () => router.refresh(),
    onError: (e) => setError(e.message),
  })

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
          e.preventDefault()
          setError('')
          update.mutate({ teacherId: teacher.id, ...form })
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <label className="text-sm font-medium">No. HP</label>
          <input value={teacher.phone} disabled className="input opacity-60 cursor-not-allowed" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Nama Lengkap *</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Jabatan *</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as typeof form.role })}
            className="input"
          >
            {ROLE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">NIP (opsional)</label>
          <input
            value={form.nip}
            onChange={(e) => setForm({ ...form, nip: e.target.value })}
            className="input"
            placeholder="Nomor Induk Pegawai"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={update.isPending}
          className="w-full bg-primary text-white rounded-lg py-2.5 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {update.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </form>

      <div className="border-t pt-4">
        <p className="text-sm font-medium mb-2">Status Guru</p>
        <button
          onClick={() => toggle.mutate({ teacherId: teacher.id, isActive: !teacher.isActive })}
          disabled={toggle.isPending}
          className={`text-sm px-4 py-2 rounded-lg border font-medium transition-colors disabled:opacity-50 ${
            teacher.isActive
              ? 'border-red-200 text-red-600 hover:bg-red-50'
              : 'border-green-200 text-green-600 hover:bg-green-50'
          }`}
        >
          {teacher.isActive ? 'Nonaktifkan Guru' : 'Aktifkan Kembali'}
        </button>
      </div>
    </div>
  )
}
