import { z } from 'zod'

export const PhoneSchema = z
  .string()
  .regex(/^(\+62|62|0)8[1-9][0-9]{7,11}$/, 'Format nomor HP tidak valid')
  .transform((val) => {
    if (val.startsWith('0')) return `+62${val.slice(1)}`
    if (val.startsWith('62')) return `+${val}`
    return val
  })

export const OtpSchema = z.string().regex(/^\d{6}$/, 'OTP harus 6 digit angka')

export const LoginSchema = z.object({
  phone: PhoneSchema,
})

export const VerifyOtpSchema = z.object({
  phone: PhoneSchema,
  otp: OtpSchema,
})

export const UpdateProfileSchema = z.object({
  name: z.string().min(2).max(100),
  avatarUrl: z.string().url().optional(),
})

export type LoginInput = z.infer<typeof LoginSchema>
export type VerifyOtpInput = z.infer<typeof VerifyOtpSchema>
