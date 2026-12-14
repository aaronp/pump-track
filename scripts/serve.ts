/** Serves dist/ as GitHub Pages would: `bun scripts/serve.ts [port]`. CORS is open, so a nano host on another
 *  origin can import http://localhost:<port>/nano.json (File › Open…). */
import { join, normalize } from 'node:path'
import { cors } from './cors.ts'

const dist = join(import.meta.dir, '..', 'dist'), port = Number(process.argv[2] ?? 4000)
const server = Bun.serve({
  port,
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    let path = normalize(decodeURIComponent(new URL(req.url).pathname)).replace(/^(\.\.[/\\])+/, '')
    if (path.endsWith('/')) path += 'index.html'
    const file = Bun.file(join(dist, path))
    return (await file.exists()) ? new Response(file, { headers: cors }) : new Response('not found', { status: 404, headers: cors })
  },
})
console.log(`serving dist/ at ${server.url}`)
