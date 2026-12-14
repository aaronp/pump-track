// The module a nano host imports (dist/module.js): the `games.pump-track` provider (default export) and its view.
// The view is <pump-track-game> plus a `target` setter: given the host's { app, runtime, pod }, it records each
// finished run on its pod, which publishes `finished`.
import type { Application, Interface } from '@pritzlaff/nano-core'
import { PumpTrackGame } from './pump-track-game.js'
import { app, game } from './pod.ts'

type Target = { app: Application; runtime: string; pod: string }
type Client = Interface.Type<typeof game.interface>

class HostedGame extends PumpTrackGame {
  #target?: Target
  client?: Client
  constructor() {
    super()
    this.addEventListener('gameover', (e) => {
      const { mode, score, ms } = (e as CustomEvent).detail
      this.client?.record({ mode, score, ms }).catch((err: unknown) => console.warn('pump-track: record failed', err))
    })
  }
  get target() { return this.#target }
  set target(t: Target | undefined) {
    this.#target = t
    try { this.client = t && t.app.runtime(t.runtime).get(game.interface, { pod: t.pod }) } catch { this.client = undefined }
  }
}

export default app.provider
export const views = { 'games.pump-track/game': 'pump-track-nano' }
if (!customElements.get('pump-track-nano')) customElements.define('pump-track-nano', HostedGame)
