'use client'

import { useState } from 'react'
import Link from 'next/link'
import { cn } from '@sekolahq/ui-web'
import { formatIDR } from '@sekolahq/utils'

interface InvoiceRow {
  id: string
  title: string
  amount: number
  paidAmount: number
  status: string
  dueDate: string
  studentName: string
  studentNis: string
  className: string
}

interface Props {
  invoices: InvoiceRow[]
  statusStyle: Record<string, { label: string; cls: string }>
  detailBasePath?: string
}

const STATUS_FILTERS = ['Semua', 'PENDING', 'PARTIAL', 'PAID', 'OVERDUE'] as const

export function InvoiceTable({ invoices, statusStyle, detailBasePath }: Props): React.JSX.Element {
  const [filter, setFilter] = useState<string>('Semua')
  const [search, setSearch] = useState('')

  const visible = invoices.filter((inv) => {
    const matchStatus = filter === 'Semua' || inv.status === filter
    const matchSearch =
      !search ||
      inv.studentName.toLowerCase().includes(search.toLowerCase()) ||
      inv.studentNis.includes(search) ||
      inv.title.toLowerCase().includes(search.toLowerCase())
    return matchStatus && matchSearch
  })

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-medium text-sm">Daftar Tagihan</p>
        <input
          type="search"
          placeholder="Cari siswa atau tagihan..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 w-full sm:w-56"
        />
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn(
              'px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors shrink-0',
              filter === s
                ? 'bg-primary text-white'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            )}
          >
            {s === 'Semua' ? 'Semua' : (statusStyle[s]?.label ?? s)}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border bg-white p-8 text-center text-sm text-muted-foreground">
          Tidak ada tagihan ditemukan
        </div>
      ) : (
        <div className="rounded-xl border bg-white overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Siswa</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Tagihan</th>
                  <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Jumlah</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Jatuh Tempo</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {visible.map((inv) => {
                  const style = statusStyle[inv.status] ?? statusStyle['PENDING']!
                  return (
                    <tr key={inv.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium">{inv.studentName}</p>
                        <p className="text-xs text-muted-foreground">{inv.studentNis} · Kelas {inv.className}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{inv.title}</td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatIDR(inv.amount)}
                        {inv.status === 'PARTIAL' && (
                          <p className="text-xs text-muted-foreground">
                            sisa {formatIDR(inv.amount - inv.paidAmount)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(inv.dueDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', style.cls)}>
                          {style.label}
                        </span>
                      </td>
                      {detailBasePath && (
                        <td className="px-4 py-3 text-right">
                          <Link href={`${detailBasePath}/${inv.id}`} className="text-primary text-xs hover:underline">
                            Detail
                          </Link>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile list */}
          <div className="md:hidden divide-y">
            {visible.map((inv) => {
              const style = statusStyle[inv.status] ?? statusStyle['PENDING']!
              return (
                <div key={inv.id} className="px-4 py-3 flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{inv.studentName}</p>
                    <p className="text-xs text-muted-foreground">{inv.title} · Kelas {inv.className}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Jatuh tempo {new Date(inv.dueDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-sm">{formatIDR(inv.amount)}</p>
                    <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', style.cls)}>
                      {style.label}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <p className="text-xs text-muted-foreground text-right">
        Menampilkan {visible.length} dari {invoices.length} tagihan
      </p>
    </div>
  )
}
