import { text } from 'node:stream/consumers'
import { loadEnv, type Plugin } from 'vite'

/** Runs the Vercel function inside `npm run dev`, so local play works without the Vercel CLI. */
export function apiDevPlugin(): Plugin {
  return {
    name: 'api-dev',
    apply: 'serve',
    configureServer(server) {
      const { ANTHROPIC_API_KEY } = loadEnv('development', server.config.root, 'ANTHROPIC_')
      if (ANTHROPIC_API_KEY) process.env.ANTHROPIC_API_KEY = ANTHROPIC_API_KEY

      server.middlewares.use('/api/interrogate', async (req, res) => {
        try {
          if (req.method !== 'POST') {
            res.writeHead(405).end()
            return
          }
          const { POST } = await server.ssrLoadModule('/api/interrogate.ts')
          const request = new Request('http://localhost/api/interrogate', { method: 'POST', body: await text(req) })
          const response: Response = await POST(request)
          res.writeHead(response.status, { 'Content-Type': 'application/json' }).end(await response.text())
        } catch (error) {
          console.error(error)
          res.writeHead(500).end()
        }
      })
    },
  }
}
