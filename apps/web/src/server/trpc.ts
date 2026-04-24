import { initTRPC, TRPCError } from '@trpc/server'
import type { NextRequest } from 'next/server'
import type { Session } from 'next-auth'
import superjson from 'superjson'
import { db } from './db'
import { auth } from '@/lib/auth'

export type Context = {
  db: typeof db
  session: Session | null
  schoolId: string | undefined
}

export async function createContext(opts: { req: NextRequest }): Promise<Context> {
  const session = await auth()
  const schoolId = (session?.user as { schoolId?: string })?.schoolId ?? undefined

  if (schoolId) {
    await db.$executeRaw`SELECT set_config('app.current_school_id', ${schoolId}, true)`
  }

  return { db, session, schoolId }
}

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape }) {
    return shape
  },
})

export const router = t.router
export const publicProcedure = t.procedure

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' })
  }
  return next({ ctx: { ...ctx, session: ctx.session } })
})

export const schoolProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!ctx.schoolId) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'No school context' })
  }
  const schoolId = ctx.schoolId
  return next({ ctx: { ...ctx, schoolId } })
})
