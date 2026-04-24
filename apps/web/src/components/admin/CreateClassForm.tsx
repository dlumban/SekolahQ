'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/trpc-client'

export function CreateClassForm(): React.JSX.Element {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', grade: 7 })
  const [error, setError] = useState('')

  const create = api.admin.createClass.useMutation({
    onSuccess: () => {
      setOpen(false)
      setForm({ name: '', grade: 7 })
      router.refresh()
    },
    onError: (e) => setError(e.message),
  })

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="text-sm font-medium bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
      >
        {open ? 'Tutup' : '+ Kelas Baru'}
      </button>

      {open && (
        <form
          onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
            e.preventDefault()
            setError('')
            create.mutate(form)
          }}
          className="mt-3 rounded-xl border bg-white p-4 space-y-3"
        >
          <p className="font-medium text-sm">Tambah Kelas</p>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Nama Kelas *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                value={form.grade}
                onChange={(e) => setForm({ ...form, grade: parseInt(e.target.value) || 7 })}
                className="input"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={create.isPending}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {create.isPending ? 'Menyimpan...' : 'Simpan Kelas'}
          </button>
        </form>
      )}
    </div>
  )
}
