import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/server/db'
import { z } from 'zod'

const schema = z.object({
  phone: z.string().regex(/^\d{9,13}$/, 'Nomor tidak valid'),
})

function generateOtp() {
  if (process.env.NODE_ENV === 'development') return '123456'
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { phone } = schema.parse(body)

    const normalizedPhone = `+62${phone}`

    const user = await db.user.findFirst({ where: { phone: normalizedPhone } })
    if (!user) {
      // Return same response to avoid user enumeration
      return NextResponse.json({ success: true })
    }

    // Expire previous codes
    await db.otpCode.updateMany({
      where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    })

    const code = generateOtp()
    const ttl = process.env.NODE_ENV === 'development' ? 24 * 60 * 60 * 1000 : 10 * 60 * 1000
    const expiresAt = new Date(Date.now() + ttl)

    await db.otpCode.create({
      data: { userId: user.id, phone: normalizedPhone, code, expiresAt },
    })

    // TODO: Send via Fonnte WhatsApp gateway
    // await sendWhatsApp(normalizedPhone, `Kode OTP SekolahQ Anda: ${code}. Berlaku 10 menit.`)
    if (process.env.NODE_ENV === 'development') {
      console.log(`[OTP] ${normalizedPhone}: ${code}`)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Nomor HP tidak valid' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Terjadi kesalahan' }, { status: 500 })
  }
}
