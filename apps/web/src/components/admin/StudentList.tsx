'use client'

import { useState } from 'react'
import Link from 'next/link'

type Student = {
  id: string
  nis: string
  name: string
  isActive: boolean
  className: string
  grade: number
  parentName: string | null
  parentPhone: string | null
}

type SchoolClass = { id: string; name: string; grade: number }

export function StudentList({
  students,
  classes,
}: {
  students: Student[]
  classes: SchoolClass[]
}): React.JSX.Element {
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('')

  const filtered = students.filter((s) => {
    const matchSearch =
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.nis.includes(search)
    const matchClass = !classFilter || s.className === classFilter
    return matchSearch && matchClass
  })

  const classNames = [...new Set(classes.map((c) => c.name))].sort()

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <input
          type="text"
          placeholder="Cari nama atau NIS..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-48 rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          <option value="">Semua Kelas</option>
          {classNames.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </div>

      <p className="text-sm text-muted-foreground">{filtered.length} siswa</p>

      {/* Table (desktop) */}
      <div className="hidden md:block rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nama</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">NIS</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Kelas</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Orang Tua</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-8 text-muted-foreground">
                  Tidak ada siswa ditemukan
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="bg-white hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{s.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{s.nis}</td>
                  <td className="px-4 py-3">{s.className}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {s.parentName ? (
                      <div>
                        <div>{s.parentName}</div>
                        <div>{s.parentPhone}</div>
                      </div>
                    ) : (
                      <span className="italic">Belum ada</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/students/${s.id}`}
                      className="text-primary text-xs hover:underline"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* List (mobile) */}
      <div className="md:hidden space-y-2">
        {filtered.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground text-sm">
            Tidak ada siswa ditemukan
          </p>
        ) : (
          filtered.map((s) => (
            <Link
              key={s.id}
              href={`/admin/students/${s.id}`}
              className="flex items-center justify-between rounded-xl border bg-white px-4 py-3"
            >
              <div>
                <p className="font-medium text-sm">{s.name}</p>
                <p className="text-xs text-muted-foreground">
                  {s.nis} · {s.className}
                </p>
              </div>
              <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
