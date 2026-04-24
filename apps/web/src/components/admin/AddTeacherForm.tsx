'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/trpc-client'

export function AddTeacherForm(): React.JSX.Element {
  const router = useRouter()
  const [form, setForm] = useState({
    name: '',
    phone: '',
    nip: '',
    role: 'GURU' as 'GURU' | 'WALI_KELAS' | 'GURU_BK',
  })
  const [error, setError] = useState('')

  const create = api.admin.createTeacher.useMutation({
    onSuccess: () => router.push('/admin/teachers'),
    onError: (e) => setError(e.message),
  })

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    create.mutate({
      name: form.name,
      phone: `+62${form.phone}`,
      nip: form.nip || undefined,
      role: form.role,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Nama Lengkap *</label>
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="input"
          placeholder="Nama guru"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Nomor WhatsApp *</label>
        <div className="flex">
          <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 bg-muted text-muted-foreground text-sm">
            +62
          </span>
          <input
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
            className="flex-1 rounded-r-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            placeholder="8123456789"
          />
        </div>
        <p className="text-xs text-muted-foreground">Digunakan sebagai username login</p>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Jabatan *</label>
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value as typeof form.role })}
          className="input"
        >
          <option value="GURU">Guru</option>
          <option value="WALI_KELAS">Wali Kelas</option>
          <option value="GURU_BK">Guru BK</option>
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
        disabled={create.isPending}
        className="w-full bg-primary text-white rounded-lg py-2.5 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
      >
        {create.isPending ? 'Menyimpan...' : 'Simpan Guru'}
      </button>
    </form>
  )
}
