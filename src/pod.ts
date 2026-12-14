// The game as a nano app `games.pump-track`: one pod, `pump-track` (a `games.pump-track.Game`). Its view calls `record` when a run ends; `record` publishes
// `finished`, which anything in the host can listen to or pipe on (a leaderboard, a log).
import { Nano, Schema } from '@pritzlaff/nano-core'
import { Type } from 'typebox'

export const Run = Schema.define(Type.Object({
  mode: Type.Union([Type.Literal('trial'), Type.Literal('jam')]),
  score: Type.Integer({ minimum: 0 }),   // trick points
  ms: Type.Integer({ minimum: 0 }),      // the run's time: what a time trial is judged on
}), 'Run')

export const game = Nano.create('games.pump-track.Game')
  .emit('finished', Run)   // no source: published by record
  .action('record', Run, Run, async (r, ctx) => {
    await ctx.publish('finished', r)
    return r
  })

// Namespaced, and the pod not just `game`, so it loads beside other games (last-orders has a `game` pod) in one host.
export const NS = 'games.pump-track'
export const app = Nano.app(NS).use({ 'pump-track': game })

/** The built dist/nano.json: the app's deployment, its module (NS) at `module`. */
export const nanoJson = (module = './module.js') => ({ ...structuredClone(app.deployment), modules: { [NS]: module } })
