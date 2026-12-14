// <pump-track-game>: the whole game as one custom element, no dependencies. The rules are in game-core.js.
// One button, PUMP: Space, Down, S or Enter, or press and hold anywhere on the track on a touch screen.
// It scales to fit its width (max 1280px, 16:9) and the viewport height.
// Event (bubbling, composed): `gameover` when a time trial or trick jam ends, detail { mode, score, ms, newBest }.
import { createGame, step, height, lap, ms, better, MODES, LAP, KEYS } from './game-core.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Space+Grotesk:wght@400;600;700&display=swap';
const C = { night: '#0D1321', cream: '#F4F1E8', yellow: '#F5C518', red: '#FF5A36', sky: '#8EC5F0', grey: '#59616C', slate: '#3B424C', blue: '#3C7DD9', grass: '#4E9A3A', dirt: '#4A3528', hill1: '#1E3A2A', hill2: '#2B5A35' };
const PX = "'Press Start 2P',monospace";

const CSS = `:host{display:block;width:min(1280px,100%,calc(100dvh * 16 / 9));aspect-ratio:16/9;overflow:hidden;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.root{width:1280px;height:720px;position:relative;overflow:hidden;transform-origin:0 0;background:${C.night};color:${C.cream};font-family:'Space Grotesk',sans-serif}
.px{font-family:${PX}}
.abs{position:absolute}
button{font-family:${PX};cursor:pointer}
button:focus-visible,canvas:focus-visible{outline:3px solid #fff;outline-offset:3px}
canvas{display:block;touch-action:none}
canvas:focus{outline:none}
@keyframes blink{0%,55%{opacity:1}56%,100%{opacity:0}}
.blink{animation:blink 1.1s steps(1) infinite}
.menu{display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:0 18px;box-sizing:border-box;border:3px solid ${C.grey};color:${C.cream};font-size:14px;background:${C.night};text-align:left}
.menu:hover,.menu:focus-visible{background:${C.yellow};color:${C.night};border-color:${C.yellow}}
.menu small{font-size:10px}
.over{position:absolute;left:340px;top:200px;width:600px;box-sizing:border-box;padding:28px 32px;display:flex;flex-direction:column;gap:18px;align-items:center;text-align:center;background:${C.night};border:4px solid ${C.yellow}}
.btn{height:48px;padding:0 20px;font-size:12px;border:3px solid ${C.yellow};background:transparent;color:${C.cream}}
.btn.primary{background:${C.yellow};color:${C.night}}`;

// The rider, origin where the wheels meet the ground, facing right.
const RIDER = [
  { d: 'M-8,-15 a14,14 0 1,0 -28,0 a14,14 0 1,0 28,0 M36,-15 a14,14 0 1,0 -28,0 a14,14 0 1,0 28,0', stroke: C.cream, w: 4 },
  { d: 'M-22,-15 L-4,-17 L12,-34 L14,-38 M-4,-17 L-10,-36 M22,-15 L14,-38 M8,-44 L18,-42', stroke: C.red, w: 4 },
  { d: 'M-4,-17 L-12,-40 L4,-60 L14,-42', stroke: C.night, w: 7 },
  { d: 'M-4,-17 L-12,-40 L4,-60 L14,-42', stroke: C.blue, w: 5 },
];
function riderSvg() {
  return RIDER.map((p) => `<path d="${p.d}" fill="none" stroke="${p.stroke}" stroke-width="${p.w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('') + `<circle cx="10" cy="-70" r="9" fill="${C.cream}"/>`;
}
const RIDER_PATHS = typeof Path2D === 'undefined' ? [] : RIDER.map((p) => ({ ...p, path: new Path2D(p.d) }));

// The title screen's backdrop, from design/Main.dc.html.
const TITLE_ART = `<svg class="abs" style="inset:0" viewBox="0 0 1280 720" width="1280" height="720" aria-hidden="true">
<g fill="${C.cream}" opacity="0.7"><rect x="140" y="60" width="4" height="4"/><rect x="320" y="120" width="4" height="4"/><rect x="610" y="40" width="4" height="4"/><rect x="880" y="90" width="4" height="4"/><rect x="1040" y="30" width="4" height="4"/><rect x="1190" y="140" width="4" height="4"/><rect x="760" y="170" width="4" height="4"/><rect x="470" y="200" width="4" height="4"/></g>
<circle cx="1080" cy="150" r="54" fill="${C.yellow}"/><g fill="${C.night}"><rect x="1020" y="158" width="120" height="6"/><rect x="1020" y="174" width="120" height="8"/><rect x="1020" y="192" width="120" height="10"/></g>
<path d="M0,420 L120,360 L260,390 L420,330 L560,370 L700,320 L860,360 L1000,310 L1140,350 L1280,320 L1280,720 L0,720 Z" fill="${C.hill1}"/>
<path d="M0,470 L180,430 L340,450 L520,410 L700,440 L880,400 L1060,430 L1280,400 L1280,720 L0,720 Z" fill="${C.hill2}"/>
<g fill="${C.slate}"><rect x="860" y="372" width="34" height="28"/><path d="M856,372 L877,356 L898,372 Z"/><rect x="902" y="366" width="46" height="34"/><path d="M898,366 L925,346 L952,366 Z"/><rect x="956" y="376" width="30" height="24"/><path d="M952,376 L971,362 L990,376 Z"/><rect x="996" y="362" width="12" height="38"/><path d="M994,362 L1002,340 L1010,362 Z"/></g>
<g stroke="${C.grey}" stroke-width="3"><line x1="0" y1="470" x2="1280" y2="470"/>${Array.from({ length: 11 }, (_, i) => `<line x1="${40 + i * 120}" y1="452" x2="${40 + i * 120}" y2="488"/>`).join('')}</g>
<path d="M0,720 L0,600 C60,600 80,560 130,560 C180,560 200,600 260,600 C320,600 340,560 390,560 C440,560 460,600 520,600 L640,600 C700,600 720,470 780,470 L900,470 C960,470 980,600 1060,600 L1280,600 L1280,720 Z" fill="${C.dirt}"/>
<path d="M0,600 C60,600 80,560 130,560 C180,560 200,600 260,600 C320,600 340,560 390,560 C440,560 460,600 520,600 L640,600 C700,600 720,470 780,470 L900,470 C960,470 980,600 1060,600 L1280,600" fill="none" stroke="${C.grass}" stroke-width="10"/>
<path d="M0,612 C60,612 80,572 130,572 C180,572 200,612 260,612 C320,612 340,572 390,572 C440,572 460,612 520,612 L640,612 C700,612 720,482 780,482 L900,482 C960,482 980,612 1060,612 L1280,612" fill="none" stroke="${C.slate}" stroke-width="22"/>
<path d="M0,620 C60,620 80,580 130,580 C180,580 200,620 260,620 C320,620 340,580 390,580 C440,580 460,620 520,620 L640,620 C700,620 720,490 780,490 L900,490 C960,490 980,620 1060,620 L1280,620" fill="none" stroke="${C.yellow}" stroke-width="3"/>
<path d="M760,470 C770,380 820,330 860,320" fill="none" stroke="${C.cream}" stroke-width="2" opacity="0.5" stroke-dasharray="6 10"/>
<g transform="translate(880 300) rotate(-200)">${riderSvg()}</g></svg>`;


const pad = (n, w) => String(n).padStart(w, '0');
const clock = (t) => `${Math.floor(t / 60)}:${pad((t % 60).toFixed(2), 5)}`;
const runText = (mode, r) => mode === 'trial' ? clock(r.ms / 1000) : `${r.score} PTS`;

export class PumpTrackGame extends HTMLElement {
  st = { screen: 'title', game: null, best: {} };   // best: mode → { score, ms }
  pump = false;
  raf = 0;
  last = 0;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>${CSS}</style><main class="root"></main>`;
    this.root = shadow.querySelector('.root');
    this.root.addEventListener('click', (e) => this.onClick(e));
    this.root.addEventListener('keydown', (e) => this.onKey(e, true));
    this.root.addEventListener('keyup', (e) => this.onKey(e, false));
    // The layout is drawn at 1280x720 and scaled to whatever width the host gets.
    this.resize = new ResizeObserver(() => { this.root.style.transform = `scale(${this.clientWidth / 1280})`; });
  }

  connectedCallback() {
    // @font-face in a shadow root is ignored, so the fonts go in the document, once.
    if (!document.querySelector(`link[href="${FONTS}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONTS }));
    this.resize.observe(this);
    this.renderTitle();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }
  disconnectedCallback() { cancelAnimationFrame(this.raf); this.resize.disconnect(); }

  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true })); }

  start(mode) {
    this.pump = false;
    this.st = { ...this.st, screen: 'game', game: createGame({ mode }) };
    this.root.innerHTML = `<canvas width="1280" height="720" tabindex="0" aria-label="${MODES[mode].label}. Hold Space to pump: on the way down for speed, let go on the way up. Hold it in the air to flip. Escape for the menu."></canvas><div id="over"></div>`;
    this.canvas = this.root.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    const hold = (on) => (e) => { if (e.target === this.canvas) { this.pump = on; if (on) this.canvas.focus(); } };
    this.canvas.addEventListener('pointerdown', hold(true));
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) this.canvas.addEventListener(t, hold(false));
    this.canvas.focus();
    this.draw();
  }

  renderTitle() {
    this.st = { ...this.st, screen: 'title', game: null };
    const jam = this.st.best.jam?.score ?? 0;
    this.root.innerHTML = `${TITLE_ART}
<div class="abs" style="left:72px;top:64px;display:flex;flex-direction:column;gap:18px">
<div class="px" style="font-size:28px;color:${C.yellow};letter-spacing:4px">EYAM</div>
<h1 class="px" style="margin:0;font-size:72px;line-height:1.05;font-weight:400;color:${C.cream};text-shadow:6px 6px 0 ${C.red}">PUMP<br>TRACK</h1>
<div class="px" style="font-size:14px;color:${C.sky};letter-spacing:3px">PUMP · FLOW · FLIP</div></div>
<nav aria-label="Game modes" class="abs" style="left:72px;top:372px;display:flex;flex-direction:column;gap:10px;width:340px">
${Object.entries(MODES).map(([id, m]) => `<button class="menu" data-mode="${id}">${m.label} <small>${this.st.best[id] ? runText(id, this.st.best[id]) : '▶'}</small></button>`).join('')}</nav>
<div class="abs px" style="right:72px;top:64px;text-align:right;font-size:14px;line-height:2">HI-SCORE<br><span style="color:${C.yellow};font-size:20px;text-shadow:3px 3px 0 ${C.night}">${pad(jam, 6)}</span></div>
<div class="abs px blink" style="left:0;right:0;bottom:28px;text-align:center;font-size:18px">PRESS PUMP TO START</div>`;
    this.root.querySelector('.menu').focus();
  }

  onClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.mode) this.start(b.dataset.mode);
    else if (b.dataset.act === 'again') this.start(this.st.game.mode);
    else if (b.dataset.act === 'title') this.renderTitle();
  }

  onKey(e, down) {
    if (this.st.screen !== 'game') {
      // On the title, PUMP starts the focused mode (Time Trial unless you've tabbed).
      if (down && (e.code === 'Space' || e.code === 'KeyS' || e.code === 'ArrowDown') && !e.repeat) {
        e.preventDefault();
        this.start(e.target.closest?.('[data-mode]')?.dataset.mode ?? 'trial');
      }
      return;
    }
    if (down && e.code === 'Escape') { e.preventDefault(); this.renderTitle(); return; }
    if (e.target !== this.canvas || !KEYS.has(e.code)) return;
    e.preventDefault();
    this.pump = down;
  }

  tick = (now) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.st.screen !== 'game') return;
    const g = this.st.game, next = step(g, { dt, pump: this.pump });
    this.st = { ...this.st, game: next };
    this.draw();
    if (next.phase === 'over' && g.phase !== 'over') this.finish(next);
  };

  finish(g) {
    const run = { score: g.score, ms: ms(g) }, newBest = better(g.mode, run, this.st.best[g.mode]);
    if (newBest) this.st = { ...this.st, best: { ...this.st.best, [g.mode]: run } };
    this.emit('gameover', { mode: g.mode, ...run, newBest });
    const title = g.mode === 'trial' ? 'FINISH' : 'TIME UP';
    this.root.querySelector('#over').innerHTML = `<div class="over" role="status">
<span class="px" style="font-size:24px;line-height:32px;color:${C.yellow}">${title}</span>
<span style="font-size:28px;font-weight:600">${runText(g.mode, run)}${newBest ? ' · NEW BEST' : ''}</span>
<div style="display:flex;gap:16px;margin-top:8px"><button class="btn primary" data-act="again">RIDE AGAIN</button><button class="btn" data-act="title">MENU</button></div></div>`;
    this.root.querySelector('[data-act="again"]').focus();
  }

  draw() {
    const g = this.st.game, x = this.ctx, cam = g.x - 360, BASE = 600;
    x.fillStyle = C.night; x.fillRect(0, 0, 1280, 720);
    x.fillStyle = C.yellow; x.beginPath(); x.arc(860, 170, 54, 0, 7); x.fill();
    x.fillStyle = C.night; x.fillRect(800, 178, 120, 6); x.fillRect(800, 194, 120, 8); x.fillRect(800, 212, 120, 10);
    // Parallax: far hills, near hills, the fence.
    const hills = (pts, fill, k) => {
      const o = -((cam * k) % 1280);
      x.fillStyle = fill;
      for (const dx of [o, o + 1280]) {
        x.beginPath(); x.moveTo(dx, 720);
        for (let i = 0; i < pts.length; i += 2) x.lineTo(dx + pts[i], pts[i + 1]);
        x.lineTo(dx + 1280, 720); x.fill();
      }
    };
    hills([0, 420, 120, 360, 260, 390, 420, 330, 560, 370, 700, 320, 860, 360, 1000, 310, 1140, 350, 1280, 420], C.hill1, 0.1);
    hills([0, 470, 180, 430, 340, 450, 520, 410, 700, 440, 880, 400, 1060, 430, 1280, 470], C.hill2, 0.25);
    x.strokeStyle = C.grey; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 470); x.lineTo(1280, 470);
    for (let p = -((cam * 0.5) % 120); p < 1280; p += 120) { x.moveTo(p, 452); x.lineTo(p, 488); }
    x.stroke();
    // The track: dirt, grass edge, then the grey and yellow lines below it, as in the design.
    const surface = (off) => { x.beginPath(); for (let sx = 0; sx <= 1280; sx += 8) x.lineTo(sx, BASE - height(cam + sx) + off); };
    surface(0); x.lineTo(1280, 720); x.lineTo(0, 720); x.fillStyle = C.dirt; x.fill();
    for (const [off, col, w] of [[12, C.slate, 22], [20, C.yellow, 3], [0, C.grass, 10]]) { surface(off); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
    // The start/finish line.
    for (let l = Math.ceil(cam / LAP) * LAP; l < cam + 1280; l += LAP) { x.fillStyle = C.cream; x.fillRect(l - cam - 3, BASE - 120, 6, 120); }
    // The rider.
    x.save();
    x.translate(360, BASE - g.y);
    x.rotate(g.crash ? Math.PI / 2 : -g.pitch);
    x.lineCap = x.lineJoin = 'round';
    x.globalAlpha = g.crash ? 0.6 : 1;
    for (const p of RIDER_PATHS) { x.strokeStyle = p.stroke; x.lineWidth = p.w; x.stroke(p.path); }
    x.fillStyle = C.cream; x.beginPath(); x.arc(10, -70, 9, 0, 7); x.fill();
    x.restore();
    // HUD.
    const m = MODES[g.mode];
    x.textBaseline = 'top'; x.font = `14px ${PX}`;
    x.fillStyle = C.yellow; x.textAlign = 'left'; x.fillText(m.label, 40, 36);
    x.fillStyle = C.cream; x.font = `24px ${PX}`;
    x.fillText(m.laps ? `LAP ${lap(g)}/${m.laps}  ${clock(g.t)}` : m.seconds ? clock(Math.max(0, m.seconds - g.t)) : `${Math.floor(g.x / 50)}M`, 40, 64);
    x.textAlign = 'right'; x.font = `14px ${PX}`; x.fillStyle = C.cream;
    x.fillText('SCORE', 1240, 36); x.fillStyle = C.yellow; x.font = `24px ${PX}`; x.fillText(pad(g.score, 6), 1240, 64);
    const best = this.st.best[g.mode];
    if (best) { x.font = `12px ${PX}`; x.fillStyle = C.sky; x.fillText('BEST ' + runText(g.mode, best), 1240, 100); }
    x.textAlign = 'left'; x.font = `14px ${PX}`; x.fillStyle = C.sky;
    x.fillText(`${Math.round(g.v / 50 * 3.6)} KM/H`, 40, 676);
    x.textAlign = 'right'; x.fillStyle = this.pump ? C.yellow : C.grey; x.fillText('PUMP', 1240, 676);
    x.textAlign = 'center';
    if (g.msgT > 0) { x.font = `22px ${PX}`; x.fillStyle = g.crash ? C.red : C.yellow; x.fillText(g.msg, 640, 180); }
    if (g.phase === 'ready' && Math.floor(performance.now() / 550) % 2 === 0) { x.font = `18px ${PX}`; x.fillStyle = C.cream; x.fillText('PRESS PUMP TO START', 640, 300); }
  }
}

if (!customElements.get('pump-track-game')) customElements.define('pump-track-game', PumpTrackGame);
