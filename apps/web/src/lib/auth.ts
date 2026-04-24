import NextAuth, { type NextAuthConfig } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { db } from '@/server/db'
import type { Role } from '@sekolahq/constants'

const config: NextAuthConfig = {
  providers: [
    CredentialsProvider({
      name: 'OTP',
      credentials: {
        phone: { label: 'Phone', type: 'tel' },
        otp: { label: 'OTP', type: 'text' },
      },
      async authorize(credentials) {
        const phone = credentials?.phone as string
        const otp = credentials?.otp as string

        if (!phone || !otp) return null

        const user = await db.user.findFirst({ where: { phone: `+62${phone}` } })
        if (!user) return null

        const otpRecord = await db.otpCode.findFirst({
          where: {
            userId: user.id,
            code: otp,
            usedAt: null,
            expiresAt: { gt: new Date() },
            attempts: { lt: 5 },
          },
        })

        if (!otpRecord) return null

        await db.otpCode.update({
          where: { id: otpRecord.id },
          data: { usedAt: new Date() },
        })

        return {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role as Role,
          schoolId: user.schoolId,
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token['id'] = user.id
        token['phone'] = (user as { phone?: string }).phone
        token['role'] = (user as { role?: Role }).role
        token['schoolId'] = (user as { schoolId?: string }).schoolId
      }
      return token
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token['id'] as string
        ;(session.user as { phone?: string }).phone = token['phone'] as string
        ;(session.user as { role?: Role }).role = token['role'] as Role
        ;(session.user as { schoolId?: string }).schoolId = token['schoolId'] as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
}

const nextAuth = NextAuth(config)
export const { handlers, auth } = nextAuth
