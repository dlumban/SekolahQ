const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

export function formatTanggal(date: Date | string, format: 'full' | 'short' | 'time' = 'full'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const hari = HARI[d.getDay()]
  const tanggal = d.getDate()
  const bulan = BULAN[d.getMonth()]
  const tahun = d.getFullYear()
  const jam = d.getHours().toString().padStart(2, '0')
  const menit = d.getMinutes().toString().padStart(2, '0')

  if (format === 'time') return `${jam}:${menit} WIB`
  if (format === 'short') return `${tanggal} ${bulan?.slice(0, 3) ?? ''} ${tahun}`
  return `${hari}, ${tanggal} ${bulan ?? ''} ${tahun}`
}

export function formatJam(date: Date | string): string {
  return formatTanggal(date, 'time')
}

export function toDateString(date: Date): string {
  return date.toISOString().split('T')[0]!
}

export function isToday(date: Date | string): boolean {
  const d = typeof date === 'string' ? new Date(date) : date
  const today = new Date()
  return (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  )
}

export function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24))
}
