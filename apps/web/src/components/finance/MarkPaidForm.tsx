'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/trpc-client'
import { formatIDR } from '@sekolahq/utils'

export function MarkPaidForm({
  invoiceId,
  remaining,
}: {
  invoiceId: string
  remaining: number
}): React.JSX.Element {
  const router = useRouter()
  const [payFull, setPayFull] = useState(true)
  const [amount, setAmount] = useState(String(remaining))
  const [error, setError] = useState('')

  const markPaid = api.finance.markPaid.useMutation({
    onSuccess: () => router.refresh(),
    onError: (e) => setError(e.message),
  })

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    markPaid.mutate({
      invoiceId,
      amount: payFull ? undefined : parseInt(amount.replace(/\D/g, ''), 10),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-3">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="radio"
            checked={payFull}
            onChange={() => setPayFull(true)}
          />
          Lunas penuh ({formatIDR(remaining)})
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="radio"
            checked={!payFull}
            onChange={() => setPayFull(false)}
          />
          Sebagian
        </label>
      </div>

      {!payFull && (
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Jumlah Bayar (Rp)</label>
          <input
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
            className="input"
            placeholder="0"
          />
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={markPaid.isPending}
        className="w-full bg-green-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
      >
        {markPaid.isPending ? 'Menyimpan...' : 'Konfirmasi Pembayaran'}
      </button>
    </form>
  )
}
