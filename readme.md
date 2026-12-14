# Eyam Pump Track

A one-button BMX pump-track game, as a web component (`<pump-track-game>`) and a [nano](https://aaronp.github.io/nano/) app.
Hold PUMP (Space, Down, S, Enter, or press and hold the track) on the downslopes for speed, let go on the way up,
and hold it in the air to backflip: finish the flip before you land.

```sh
make dev     # play it at http://localhost:3000, with hot reload
make test
make build   # dist/: the site, module.js and nano.json
make serve   # build, then serve dist/ as GitHub Pages would
```

- `design/`: the title-screen mockup (`Main.dc.html`) the game's look comes from.
- `src/game-core.js`: the rules and the track, pure. `src/pump-track-game.js`: the element, three modes (time trial:
  3 laps against the clock; free ride; trick jam: 60s of flips). It fires `gameover` when a time trial or trick jam ends,
  detail `{ mode, score, ms, newBest }`. It scales to its width (max 1280px, 16:9) and the screen's height.
- `src/pod.ts`: the app `games.pump-track`, its one pod `pump-track` (a `games.pump-track.Game`). Its `record` action publishes `finished`. `src/module.ts` is what nano
  imports: the provider and the view `<pump-track-nano>`, which records each finished run.
- `site/index.html`: the page around the game. **Install in nano** opens `https://aaronp.github.io/nano/?src=<this site>/nano.json`.
- `.github/workflows/pages.yml` publishes `dist/` on push to `master` (Settings → Pages → Source: GitHub Actions).
