import { createTRPCClient, httpBatchLink } from '@trpc/client'
import type { AnyRouter } from '@trpc/server'
import superjson from 'superjson'

export function getBaseUrl(): string {
  if (typeof window !== 'undefined') return ''
  if (process.env['VERCEL_URL']) return `https://${process.env['VERCEL_URL']}`
  if (process.env['RAILWAY_STATIC_URL']) return `https://${process.env['RAILWAY_STATIC_URL']}`
  return `http://localhost:${process.env['PORT'] ?? 3000}`
}

export function createApiClient<TRouter extends AnyRouter>() {
  return createTRPCClient<TRouter>({
    links: [
      httpBatchLink({
        url: `${getBaseUrl()}/api/trpc`,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        transformer: superjson as any,
      }),
    ],
  })
}
