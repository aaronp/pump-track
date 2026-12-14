/**
 * Builds dist/ (`bun scripts/build.ts`), the GitHub Pages site:
 * - index.html + its bundle: the page with <pump-track-game>;
 * - module.js: the nano module (provider + view), nano-core and typebox left bare for the host's import map;
 * - nano.json: the app's deployment, naming ./module.js, or `${PUBLIC_URL}module.js` when PUBLIC_URL is set, so a
 *   downloaded copy still finds its module.
 */
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { nanoJson } from '../src/pod.ts'

const root = join(import.meta.dir, '..'), dist = join(root, 'dist'), PUBLIC_URL = process.env.PUBLIC_URL
const ok = (r: Awaited<ReturnType<typeof Bun.build>>) => { if (!r.success) throw new AggregateError(r.logs, 'build failed') }
rmSync(dist, { recursive: true, force: true })

ok(await Bun.build({ entrypoints: [join(root, 'site/index.html')], outdir: dist, minify: true }))
ok(await Bun.build({
  entrypoints: [join(root, 'src/module.ts')], outdir: dist, naming: 'module.js', format: 'esm', target: 'browser', minify: true,
  external: ['@pritzlaff/nano-core', '@pritzlaff/nano-core/*', 'typebox', 'typebox/*'],
}))
writeFileSync(join(dist, 'nano.json'), JSON.stringify(nanoJson(PUBLIC_URL ? new URL('module.js', PUBLIC_URL).href : './module.js'), null, 2) + '\n')
console.log('built dist/ (index.html, module.js, nano.json)')
