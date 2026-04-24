'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { trpc } from '@/lib/trpc-client'
import { formatIDR } from '@sekolahq/utils'
import { cn } from '@sekolahq/ui-web'

interface Props {
  invoiceId: string
  amount: number
}

type PaymentMethod = 'VA_BCA' | 'VA_MANDIRI' | 'VA_BNI' | 'VA_BRI' | 'QRIS' | 'GOPAY' | 'OVO' | 'DANA'

const METHOD_GROUPS = [
  {
    label: 'Transfer Bank (Virtual Account)',
    methods: [
      { id: 'VA_BCA' as PaymentMethod, name: 'BCA', color: 'text-blue-700' },
      { id: 'VA_MANDIRI' as PaymentMethod, name: 'Mandiri', color: 'text-yellow-700' },
      { id: 'VA_BNI' as PaymentMethod, name: 'BNI', color: 'text-orange-700' },
      { id: 'VA_BRI' as PaymentMethod, name: 'BRI', color: 'text-blue-600' },
    ],
  },
  {
    label: 'QRIS',
    methods: [
      { id: 'QRIS' as PaymentMethod, name: 'QRIS (semua e-wallet)', color: 'text-purple-700' },
    ],
  },
  {
    label: 'E-Wallet',
    methods: [
      { id: 'GOPAY' as PaymentMethod, name: 'GoPay', color: 'text-green-700' },
      { id: 'OVO' as PaymentMethod, name: 'OVO', color: 'text-purple-600' },
      { id: 'DANA' as PaymentMethod, name: 'DANA', color: 'text-blue-500' },
    ],
  },
]

type PaymentResult = {
  paymentId: string
  method: PaymentMethod
  amount: number
  bankCode: string | null
  vaNumber: string | null
  qrisUrl: string | null
  ewalletDeeplink: string | null
  expiresAt: string
}

export function PaymentMethodPicker({ invoiceId, amount }: Props): React.JSX.Element {
  const router = useRouter()
  const [selected, setSelected] = useState<PaymentMethod | null>(null)
  const [result, setResult] = useState<PaymentResult | null>(null)
  const [copied, setCopied] = useState(false)

  const initiateMutation = trpc.finance.initiatePayment.useMutation({
    onSuccess: (data) => setResult(data as PaymentResult),
  })

  async function handlePay() {
    if (!selected) return
    initiateMutation.mutate({ invoiceId, method: selected, amount })
  }

  function copyVA() {
    if (!result?.vaNumber) return
    navigator.clipboard.writeText(result.vaNumber)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (result) {
    const expiresAt = new Date(result.expiresAt)
    const isVA = result.method.startsWith('VA_')
    const bankName = result.bankCode ?? ''

    return (
      <div className="space-y-4">
        <div className="rounded-xl border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="font-semibold">Instruksi Pembayaran</p>
            <span className="text-xs text-muted-foreground">
              Berlaku hingga {expiresAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <div className="text-center py-2">
            <p className="text-sm text-muted-foreground">Total yang harus dibayar</p>
            <p className="text-3xl font-bold mt-1">{formatIDR(result.amount)}</p>
          </div>

          {isVA && result.vaNumber && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Nomor Virtual Account {bankName}</p>
              <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-4 py-3">
                <p className="flex-1 font-mono text-lg font-semibold tracking-widest">{result.vaNumber}</p>
                <button
                  onClick={copyVA}
                  className="text-xs font-medium text-primary hover:underline shrink-0"
                >
                  {copied ? 'Tersalin!' : 'Salin'}
                </button>
              </div>
              <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                <li>Buka aplikasi mobile banking atau ATM {bankName}</li>
                <li>Pilih Transfer → Virtual Account</li>
                <li>Masukkan nomor VA di atas</li>
                <li>Konfirmasi jumlah {formatIDR(result.amount)}</li>
              </ol>
            </div>
          )}

          {result.method === 'QRIS' && (
            <div className="text-center space-y-2">
              <p className="text-sm font-medium">Scan QRIS dengan aplikasi pembayaran apapun</p>
              <div className="mx-auto w-48 h-48 bg-muted rounded-xl flex items-center justify-center text-muted-foreground text-sm">
                [QRIS Placeholder]
              </div>
            </div>
          )}

          {result.ewalletDeeplink && (
            <a
              href={result.ewalletDeeplink}
              className="block w-full text-center bg-primary text-white py-3 rounded-xl font-semibold text-sm hover:bg-primary/90 transition-colors"
            >
              Buka {result.method}
            </a>
          )}
        </div>

        <button
          onClick={() => router.push('/parent/finance')}
          className="w-full border rounded-xl py-3 text-sm font-medium hover:bg-muted transition-colors"
        >
          Kembali ke Tagihan
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <p className="font-medium text-sm">Pilih Metode Pembayaran</p>

      {METHOD_GROUPS.map((group) => (
        <div key={group.label} className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
            {group.label}
          </p>
          <div className="rounded-xl border bg-white overflow-hidden divide-y">
            {group.methods.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelected(m.id)}
                className={cn(
                  'w-full flex items-center justify-between px-4 py-3 text-sm transition-colors',
                  selected === m.id ? 'bg-primary/5' : 'hover:bg-muted/50'
                )}
              >
                <span className={cn('font-medium', m.color)}>{m.name}</span>
                <div className={cn(
                  'w-5 h-5 rounded-full border-2 transition-all',
                  selected === m.id ? 'border-primary bg-primary' : 'border-muted-foreground/30'
                )}>
                  {selected === m.id && (
                    <div className="w-full h-full rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      ))}

      <div className="sticky bottom-20 md:bottom-4 pt-2">
        <button
          onClick={handlePay}
          disabled={!selected || initiateMutation.isPending}
          className="w-full bg-primary text-white rounded-xl py-3.5 font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg"
        >
          {initiateMutation.isPending
            ? 'Memproses...'
            : selected
              ? `Bayar ${formatIDR(amount)}`
              : 'Pilih metode pembayaran'}
        </button>
      </div>
    </div>
  )
}
