/** `make dev`: the page with hot reload, plus /nano.json and /module.js (built per request), open to nano's origin,
 *  so Install in nano works against localhost. `bun scripts/dev.ts [port]`. */
import page from '../site/index.html'
import { join } from 'node:path'
import { cors } from './cors.ts'
import { nanoJson } from '../src/pod.ts'

const root = join(import.meta.dir, '..'), port = Number(process.argv[2] ?? 3000)

async function moduleJs() {
  const r = await Bun.build({ entrypoints: [join(root, 'src/module.ts')], format: 'esm', target: 'browser', external: ['@pritzlaff/nano-core', '@pritzlaff/nano-core/*', 'typebox', 'typebox/*'] })
  if (!r.success) return new Response(r.logs.join('\n'), { status: 500, headers: cors })
  return new Response(await r.outputs[0].text(), { headers: { ...cors, 'Content-Type': 'text/javascript' } })
}

const server = Bun.serve({
  port,
  development: true,
  routes: { '/': page },
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    const { pathname } = new URL(req.url)
    if (pathname === '/nano.json') return Response.json(nanoJson(), { headers: cors })
    if (pathname === '/module.js') return moduleJs()
    return new Response('not found', { status: 404, headers: cors })
  },
})
console.log(`dev server at ${server.url} (nano.json at ${server.url}nano.json)`)
