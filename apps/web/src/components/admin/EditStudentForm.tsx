'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/trpc-client'

type Props = {
  student: {
    id: string
    nis: string
    nisn: string
    name: string
    classId: string
    isActive: boolean
    parentName: string
    parentPhone: string
  }
  classes: { id: string; name: string; grade: number }[]
}

export function EditStudentForm({ student, classes }: Props): React.JSX.Element {
  const router = useRouter()
  const [form, setForm] = useState({
    name: student.name,
    nisn: student.nisn,
    classId: student.classId,
  })
  const [error, setError] = useState('')

  const update = api.admin.updateStudent.useMutation({
    onSuccess: () => router.push('/admin/students'),
    onError: (e) => setError(e.message),
  })

  const toggle = api.admin.toggleStudentActive.useMutation({
    onSuccess: () => router.refresh(),
    onError: (e) => setError(e.message),
  })

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
          e.preventDefault()
          setError('')
          update.mutate({ studentId: student.id, ...form })
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <label className="text-sm font-medium">NIS</label>
          <input value={student.nis} disabled className="input opacity-60 cursor-not-allowed" />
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
          <label className="text-sm font-medium">NISN</label>
          <input
            value={form.nisn}
            onChange={(e) => setForm({ ...form, nisn: e.target.value })}
            className="input"
            placeholder="Opsional"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Kelas *</label>
          <select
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
        <p className="text-sm font-medium mb-2">Status Siswa</p>
        <button
          onClick={() => toggle.mutate({ studentId: student.id, isActive: !student.isActive })}
          disabled={toggle.isPending}
          className={`text-sm px-4 py-2 rounded-lg border font-medium transition-colors disabled:opacity-50 ${
            student.isActive
              ? 'border-red-200 text-red-600 hover:bg-red-50'
              : 'border-green-200 text-green-600 hover:bg-green-50'
          }`}
        >
          {student.isActive ? 'Nonaktifkan Siswa' : 'Aktifkan Kembali'}
        </button>
      </div>
    </div>
  )
}
