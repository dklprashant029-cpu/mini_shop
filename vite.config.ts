import { readFileSync } from 'node:fs'
import path from 'node:path'
import { parseEnv } from 'node:util'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Runs api/payment.ts inside `npm run dev`, as Vercel does online. The keys stay on this side; the browser never gets them. */
function paymentApi(): Plugin {
  return {
    name: 'payment-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/payment', async (req, res) => {
        try {
          /* Read each time, so a key that has just been replaced is used without a restart */
          const env = parseEnv(readFileSync(path.join(server.config.root, '.env.local'), 'utf8'))
          for (const name of ['VITE_SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'KHALTI_SECRET_KEY']) process.env[name] = env[name] ?? ''
          /* Without SHOP_URL, Khalti sends the buyer back to this dev server */
          process.env.SHOP_URL = env.SHOP_URL || server.resolvedUrls?.local[0] || ''
          const parts: Buffer[] = []
          for await (const part of req) parts.push(part as Buffer)
          const { POST } = await server.ssrLoadModule('/api/payment.ts') as typeof import('./api/payment')
          const answer = req.method === 'POST'
            ? await POST(new Request('http://localhost/api/payment', {
              method: 'POST', headers: { authorization: req.headers.authorization ?? '' }, body: Buffer.concat(parts),
            }))
            : new Response(null, { status: 405 })
          res.writeHead(answer.status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(await answer.text())
        } catch (problem) {
          console.error(problem)
          res.writeHead(500).end()
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), paymentApi()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
})
