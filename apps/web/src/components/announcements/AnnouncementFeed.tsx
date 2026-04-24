'use client'

import { useState } from 'react'
import { api } from '@/lib/trpc-client'
import { formatDistanceToNow } from 'date-fns'
import { id } from 'date-fns/locale'

const TARGET_LABEL: Record<string, string> = {
  ALL: 'Semua',
  ORANG_TUA: 'Orang Tua',
  SISWA: 'Siswa',
  GURU: 'Guru',
}

export function AnnouncementFeed({ canCreate }: { canCreate?: boolean }): React.JSX.Element {
  const { data, isLoading, refetch } = api.announcements.list.useQuery({ limit: 30 })
  const [showForm, setShowForm] = useState(false)

  return (
    <div className="space-y-4">
      {canCreate && (
        <div className="flex justify-end">
          <button
            onClick={() => setShowForm((v) => !v)}
            className="text-sm font-medium bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            {showForm ? 'Tutup' : '+ Pengumuman Baru'}
          </button>
        </div>
      )}

      {showForm && (
        <CreateAnnouncementForm
          onSuccess={() => {
            setShowForm(false)
            refetch()
          }}
        />
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl border bg-muted/30 animate-pulse" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-sm">Belum ada pengumuman.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data?.items.map((ann) => (
            <div
              key={ann.id}
              className={`rounded-xl border bg-white p-4 space-y-2 ${ann.isPinned ? 'border-primary/30 bg-primary/5' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {ann.isPinned && (
                    <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                      Pinned
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {TARGET_LABEL[ann.targetType] ?? ann.targetType}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground shrink-0">
                  {formatDistanceToNow(new Date(ann.publishedAt), { addSuffix: true, locale: id })}
                </span>
              </div>
              <p className="font-semibold text-sm">{ann.title}</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{ann.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function CreateAnnouncementForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    title: '',
    content: '',
    targetType: 'ALL' as 'ALL' | 'ORANG_TUA' | 'SISWA' | 'GURU',
    isPinned: false,
  })
  const [error, setError] = useState('')

  const create = api.announcements.create.useMutation({
    onSuccess,
    onError: (e) => setError(e.message),
  })

  return (
    <form
      onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setError('')
        create.mutate(form)
      }}
      className="rounded-xl border bg-white p-4 space-y-3"
    >
      <p className="font-medium text-sm">Pengumuman Baru</p>

      <input
        required
        minLength={3}
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
        className="input"
        placeholder="Judul pengumuman"
      />

      <textarea
        required
        minLength={10}
        value={form.content}
        onChange={(e) => setForm({ ...form, content: e.target.value })}
        className="input min-h-24 resize-none"
        placeholder="Isi pengumuman..."
      />

      <div className="flex gap-3 flex-wrap items-center">
        <select
          value={form.targetType}
          onChange={(e) => setForm({ ...form, targetType: e.target.value as typeof form.targetType })}
          className="rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          <option value="ALL">Semua</option>
          <option value="ORANG_TUA">Orang Tua</option>
          <option value="SISWA">Siswa</option>
          <option value="GURU">Guru</option>
        </select>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={form.isPinned}
            onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
            className="rounded"
          />
          Sematkan
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={create.isPending}
        className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
      >
        {create.isPending ? 'Menyimpan...' : 'Kirim Pengumuman'}
      </button>
    </form>
  )
}
