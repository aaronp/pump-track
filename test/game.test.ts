import { expect, test } from 'bun:test'
import { $ } from 'bun'
import { join } from 'node:path'
import { createGame, step, slope } from '../src/game-core.js'
import { game } from '../src/pod.ts'

const root = join(import.meta.dir, '..')

// A time trial ridden by a policy: is PUMP held, given the state?
function ride(pump: (g: any) => boolean) {
  let g = createGame({ mode: 'trial' })
  for (let i = 0; i < 20000 && g.phase !== 'over'; i++) g = step(g, { dt: 1 / 60, pump: g.phase === 'ready' || pump(g) })
  return g
}

test('pumping the downslopes is faster than coasting, and pumping the upslopes is slower', () => {
  const good = ride((g) => !g.air && slope(g.x) < 0), coast = ride(() => false), bad = ride((g) => !g.air && slope(g.x) > 0)
  for (const g of [good, coast, bad]) expect(g.phase).toBe('over')
  expect(good.t).toBeLessThan(coast.t)
  expect(coast.t).toBeLessThan(bad.t)
  expect(ride((g) => !g.air && slope(g.x) < 0)).toEqual(good)   // deterministic
})

test('a whole flip scores, a half flip crashes', () => {
  let g: any = { ...createGame({ mode: 'jam' }), phase: 'ride', air: true, x: 100, y: 200, vx: 500, vy: 0 }
  const flip = (g: any, turns: number) => { g = step(g, { dt: 0, pump: false }); while (g.spin < turns * 2 * Math.PI) g = step(g, { dt: 1 / 120, pump: true }); while (g.air) g = step(g, { dt: 1 / 120, pump: false }); return g }
  expect(flip({ ...g, y: 800 }, 1)).toMatchObject({ crash: 0, msg: expect.stringContaining('BACKFLIP') })
  expect(flip({ ...g, y: 800 }, 1).score).toBeGreaterThanOrEqual(1000)
  expect(flip({ ...g, y: 800 }, 0.5).crash).toBeGreaterThan(0)
})

test('record publishes finished', async () => {
  const client = await game.deploy()
  const heard = client.finished()[Symbol.asyncIterator]()
  const next = heard.next()
  const r = { mode: 'trial' as const, score: 1200, ms: 24600 }
  expect(await client.record(r)).toEqual(r)
  expect((await next).value).toEqual(r)
  await expect(client.record({ ...r, ms: -1 })).rejects.toThrow(/invalid-input/)
})

test('the build: module.js leaves nano-core bare, nano.json names it', async () => {
  await $`bun scripts/build.ts`.cwd(root).quiet()
  expect(await Bun.file(join(root, 'dist/module.js')).text()).toMatch(/from"@pritzlaff\/nano-core"/)
  expect((await Bun.file(join(root, 'dist/nano.json')).json()).modules).toEqual({ 'games.pump-track': './module.js' })
  expect(await Bun.file(join(root, 'dist/index.html')).exists()).toBe(true)
}, 30000)
