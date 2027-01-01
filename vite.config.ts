import { readFileSync } from 'node:fs'
import path from 'node:path'
import { parseEnv } from 'node:util'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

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

/**
 * Makes the shop installable and writes the service worker that keeps its files for offline use.
 * It must never keep accounts, orders or payments: only the shop's own files and product photos
 * are listed here. products.tsx saves the public catalogue itself.
 */
const pwa = VitePWA({
  registerType: 'autoUpdate', /* UpdateNotice.tsx loads the page again when a new version arrives, or asks first if there is a cart */
  injectRegister: 'script-defer',
  manifest: {
    id: '/',
    name: 'HimalayaTech Hub',
    short_name: 'HimalayaTech',
    description: 'Phone and laptop accessories with prices in Nepali rupees.',
    lang: 'en',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#101827',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    /* Without these a new version waits until every tab of the shop is closed. The plugin doesn't add them for script-defer */
    skipWaiting: true,
    clientsClaim: true,
    globPatterns: ['**/*.{html,js,css,svg,png,jpg,woff2}'],
    globIgnores: ['**/products/more/**', '**/products/small/*-[2-5].jpg'], /* second photos: not worth every visitor's data */
    navigateFallback: '/index.html',
    navigateFallbackDenylist: [/^\/api\//],
    runtimeCaching: [{
      urlPattern: ({ url }) => url.pathname.startsWith('/storage/v1/object/public/product-images/'),
      handler: 'CacheFirst', /* a changed photo gets a new name */
      options: { cacheName: 'product-photos', matchOptions: { ignoreVary: true }, fetchOptions: { mode: 'cors', credentials: 'omit' } },
    }],
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), paymentApi(), pwa],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
})
