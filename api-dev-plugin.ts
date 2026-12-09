import { Readable } from 'node:stream'
import { text } from 'node:stream/consumers'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream } from 'node:stream/web'
import { loadEnv, type Plugin } from 'vite'

const ROUTES = ['/api/interrogate', '/api/daily']

/** Runs the Vercel functions inside `npm run dev`, so local play works without the Vercel CLI. */
export function apiDevPlugin(): Plugin {
  return {
    name: 'api-dev',
    apply: 'serve',
    configureServer(server) {
      const { ANTHROPIC_API_KEY } = loadEnv('development', server.config.root, 'ANTHROPIC_')
      if (ANTHROPIC_API_KEY) process.env.ANTHROPIC_API_KEY = ANTHROPIC_API_KEY

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        if (!ROUTES.includes(url.pathname)) return next()
        try {
          const method = req.method ?? 'GET'
          const handler = (await server.ssrLoadModule(`${url.pathname}.ts`))[method]
          if (!handler) {
            res.writeHead(405).end()
            return
          }
          const body = method === 'POST' ? await text(req) : undefined
          const response: Response = await handler(new Request(url, { method, body }))
          res.writeHead(response.status, Object.fromEntries(response.headers))
          if (response.body) await pipeline(Readable.fromWeb(response.body as ReadableStream), res)
          else res.end()
        } catch (error) {
          console.error(error)
          if (!res.headersSent) res.writeHead(500)
          res.end()
        }
      })
    },
  }
}
