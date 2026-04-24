'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/trpc-client'

type SchoolClass = { id: string; name: string; grade: number }

type ParsedRow = {
  nis: string
  name: string
  nisn?: string
  classId: string
  parentName?: string
  parentPhone?: string
  _error?: string
}

const TEMPLATE_HEADERS = ['NIS*', 'Nama Lengkap*', 'Kelas*', 'NISN', 'Nama Orang Tua', 'No HP Orang Tua (+62...)']

export function ImportStudentsForm({ classes }: { classes: SchoolClass[] }): React.JSX.Element {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [fileName, setFileName] = useState('')
  const [parseError, setParseError] = useState('')
  const [result, setResult] = useState<{ created: number; skipped: number; errors: string[] } | null>(null)

  const classMap = Object.fromEntries(classes.map((c) => [c.name.toLowerCase().trim(), c.id]))

  const bulk = api.admin.bulkCreateStudents.useMutation({
    onSuccess: (data) => {
      setResult(data)
      if (data.created > 0) router.refresh()
    },
    onError: (e) => setParseError(e.message),
  })

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setParseError('')
    setRows([])
    setResult(null)

    try {
      const { read, utils } = await import('xlsx')
      const buffer = await file.arrayBuffer()
      const wb = read(buffer)
      const ws = wb.Sheets[wb.SheetNames[0]!]!
      const raw = utils.sheet_to_json<Record<string, string>>(ws, { defval: '' })

      const parsed: ParsedRow[] = raw.map((r, i) => {
        const nis = String(r['NIS*'] ?? r['NIS'] ?? '').trim()
        const name = String(r['Nama Lengkap*'] ?? r['Nama'] ?? '').trim()
        const className = String(r['Kelas*'] ?? r['Kelas'] ?? '').trim()
        const classId = classMap[className.toLowerCase()]

        if (!nis || !name) return { nis, name, classId: '', _error: `Baris ${i + 2}: NIS dan Nama wajib diisi` }
        if (!classId) return { nis, name, classId: '', _error: `Baris ${i + 2}: Kelas "${className}" tidak ditemukan` }

        const rawPhone = String(r['No HP Orang Tua (+62...)'] ?? r['No HP Orang Tua'] ?? '').trim()
        const parentPhone = rawPhone
          ? rawPhone.startsWith('+62') ? rawPhone : `+62${rawPhone.replace(/^0/, '')}`
          : undefined

        return {
          nis,
          name,
          classId,
          nisn: String(r['NISN'] ?? '').trim() || undefined,
          parentName: String(r['Nama Orang Tua'] ?? '').trim() || undefined,
          parentPhone,
        }
      })

      setRows(parsed)
    } catch {
      setParseError('Gagal membaca file. Pastikan format file adalah .xlsx atau .csv.')
    }
  }

  const validRows = rows.filter((r) => !r._error)
  const errorRows = rows.filter((r) => r._error)

  function downloadTemplate() {
    import('xlsx').then(({ utils, writeFile }) => {
      const ws = utils.aoa_to_sheet([
        TEMPLATE_HEADERS,
        ['2024001', 'Budi Santoso', 'VII A', '1234567890', 'Siti Aminah', '+6281234567890'],
      ])
      const wb = utils.book_new()
      utils.book_append_sheet(wb, ws, 'Siswa')
      writeFile(wb, 'template_import_siswa.xlsx')
    })
  }

  return (
    <div className="space-y-6">
      {/* Template download */}
      <div className="rounded-xl border bg-white p-4 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-medium text-sm">Template Excel</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Download template untuk memastikan format data yang benar.
            </p>
          </div>
          <button
            onClick={downloadTemplate}
            className="shrink-0 text-sm text-primary hover:underline font-medium"
          >
            Download Template
          </button>
        </div>

        <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3 space-y-1">
          <p className="font-medium text-foreground mb-1">Kolom yang dibutuhkan:</p>
          {TEMPLATE_HEADERS.map((h) => (
            <p key={h}>• {h}</p>
          ))}
          <p className="mt-2">Kelas harus sesuai dengan nama kelas yang sudah dibuat (contoh: VII A)</p>
        </div>
      </div>

      {/* File upload */}
      <div className="rounded-xl border bg-white p-4 space-y-3">
        <p className="font-medium text-sm">Upload File</p>
        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
        >
          <p className="text-sm font-medium">{fileName || 'Klik untuk pilih file'}</p>
          <p className="text-xs text-muted-foreground mt-1">.xlsx atau .csv</p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={handleFile}
        />
        {parseError && <p className="text-sm text-red-600">{parseError}</p>}
      </div>

      {/* Preview */}
      {rows.length > 0 && (
        <div className="rounded-xl border bg-white overflow-hidden">
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <p className="font-medium text-sm">
              Preview — {validRows.length} valid
              {errorRows.length > 0 && <span className="text-red-600"> · {errorRows.length} error</span>}
            </p>
          </div>

          {errorRows.length > 0 && (
            <div className="px-4 py-3 bg-red-50 border-b space-y-1">
              {errorRows.map((r, i) => (
                <p key={i} className="text-xs text-red-700">{r._error}</p>
              ))}
            </div>
          )}

          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 sticky top-0">
                <tr>
                  <th className="text-left px-3 py-2 font-medium text-muted-foreground">NIS</th>
                  <th className="text-left px-3 py-2 font-medium text-muted-foreground">Nama</th>
                  <th className="text-left px-3 py-2 font-medium text-muted-foreground">Kelas</th>
                  <th className="text-left px-3 py-2 font-medium text-muted-foreground">Orang Tua</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {validRows.map((r, i) => {
                  const cls = classes.find((c) => c.id === r.classId)
                  return (
                    <tr key={i} className="bg-white">
                      <td className="px-3 py-2">{r.nis}</td>
                      <td className="px-3 py-2">{r.name}</td>
                      <td className="px-3 py-2">{cls?.name ?? '-'}</td>
                      <td className="px-3 py-2 text-muted-foreground">{r.parentName ?? '-'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="rounded-xl border bg-green-50 border-green-200 p-4 space-y-1">
          <p className="font-medium text-sm text-green-800">Import selesai</p>
          <p className="text-sm text-green-700">{result.created} siswa berhasil ditambahkan</p>
          {result.skipped > 0 && (
            <p className="text-sm text-yellow-700">{result.skipped} siswa dilewati (NIS sudah ada)</p>
          )}
          {result.errors.length > 0 && (
            <p className="text-sm text-red-700">{result.errors.length} gagal: {result.errors.join(', ')}</p>
          )}
        </div>
      )}

      {validRows.length > 0 && !result && (
        <button
          onClick={() => bulk.mutate(validRows.map((r) => ({
            nis: r.nis,
            name: r.name,
            classId: r.classId,
            nisn: r.nisn,
            parentName: r.parentName,
            parentPhone: r.parentPhone,
          })))}
          disabled={bulk.isPending}
          className="w-full bg-primary text-white rounded-xl py-3 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {bulk.isPending ? `Mengimport ${validRows.length} siswa...` : `Import ${validRows.length} Siswa`}
        </button>
      )}
    </div>
  )
}
