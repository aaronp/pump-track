// The game as a nano app: one pod, `pumptrack.Game`. Its view calls `record` when a run ends; `record` publishes
// `finished`, which anything in the host can listen to or pipe on (a leaderboard, a log).
import { Nano, Schema } from '@pritzlaff/nano-core'
import { Type } from 'typebox'

export const Run = Schema.define(Type.Object({
  mode: Type.Union([Type.Literal('trial'), Type.Literal('jam')]),
  score: Type.Integer({ minimum: 0 }),   // trick points
  ms: Type.Integer({ minimum: 0 }),      // the run's time: what a time trial is judged on
}), 'Run')

export const game = Nano.create('pumptrack.Game')
  .emit('finished', Run)   // no source: published by record
  .action('record', Run, Run, async (r, ctx) => {
    await ctx.publish('finished', r)
    return r
  })

export const app = Nano.app('pumptrack').use({ game })

/** The built dist/nano.json: the app's deployment, its module (`pumptrack`) at `module`. */
export const nanoJson = (module = './module.js') => ({ ...structuredClone(app.deployment), modules: { pumptrack: module } })
