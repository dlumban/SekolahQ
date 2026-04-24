import { initTRPC } from '@trpc/server'
import superjson from 'superjson'
import type { Context } from './trpc'

export const t = initTRPC.context<Context>().create({
  transformer: superjson,
})
