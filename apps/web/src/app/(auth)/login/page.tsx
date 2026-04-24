'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'

type Step = 'phone' | 'otp'

export default function LoginPage(): React.JSX.Element {
  const router = useRouter()
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Gagal mengirim OTP')
        return
      }

      setStep('otp')
    } catch {
      setError('Terjadi kesalahan. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const result = await signIn('credentials', {
        phone,
        otp,
        redirect: false,
      })

      if (result?.error) {
        setError('OTP tidak valid atau sudah kadaluarsa')
        return
      }

      router.push('/')
      router.refresh()
    } catch {
      setError('Terjadi kesalahan. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border p-8">
      {step === 'phone' ? (
        <form onSubmit={handleRequestOtp} className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">Masuk</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Masukkan nomor WhatsApp Anda untuk menerima kode OTP
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="phone" className="text-sm font-medium">
              Nomor WhatsApp
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 bg-muted text-muted-foreground text-sm">
                +62
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                placeholder="8123456789"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                className="flex-1 rounded-r-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                required
                minLength={9}
                maxLength={13}
                autoComplete="tel"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading || phone.length < 9}
            className="w-full bg-primary text-white rounded-lg py-2.5 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Mengirim...' : 'Kirim Kode OTP'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">Masukkan Kode OTP</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Kode 6 digit telah dikirim ke WhatsApp{' '}
              <span className="font-medium text-foreground">+62{phone}</span>
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="otp" className="text-sm font-medium">
              Kode OTP
            </label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full rounded-md border px-3 py-2 text-center text-2xl tracking-widest font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
              required
              minLength={6}
              maxLength={6}
              autoComplete="one-time-code"
              autoFocus
            />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading || otp.length < 6}
            className="w-full bg-primary text-white rounded-lg py-2.5 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Memverifikasi...' : 'Masuk'}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep('phone')
              setOtp('')
              setError(null)
            }}
            className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Ganti nomor
          </button>
        </form>
      )}
    </div>
  )
}
