// Original artwork: map contours drawn as halftone dots. Nothing here is copied from another site.
const G = 64, grid = new Float32Array((G + 1) * (G + 1)); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < grid.length; i++) grid[i] = rnd();
const sm = t => t * t * (3 - 2 * t);
function noise(x, y) { x = ((x % G) + G) % G; y = ((y % G) + G) % G; const i = x | 0, j = y | 0, u = sm(x - i), v = sm(y - j), w = G + 1, a = grid[j * w + i], b = grid[j * w + i + 1], c = grid[(j + 1) * w + i], d = grid[(j + 1) * w + i + 1]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const land = (x, y) => noise(x, y) * .62 + noise(x * 2.1 + 9, y * 2.1 + 4) * .27 + noise(x * 4.3, y * 4.3 + 20) * .11;
const F = {
  land: (x, y, t) => { const h = land(x * 3.1 + t * .05, y * 3.1 + 11 - t * .02), c = Math.abs(((h * 7) % 1) - .5) * 2; return .12 + sm(Math.min(1, Math.max(0, (h - .3) * 2.2))) * .55 + (c > .82 ? .3 : 0); },
  contour: (x, y) => { const h = land(x * 2 + 3, y * 2 + 5), c = Math.abs(((h * 13) % 1) - .5) * 2; return c > .55 ? .95 : .14 + h * .3; },
  route: (x, y) => { const r = [.28, .5, .74].map((o, i) => Math.abs(y - (o + Math.sin(x * 3.4 + i * 1.8) * .13))), m = Math.min(...r); let v = m < .028 ? .95 : .1 + land(x * 4, y * 4) * .35; for (const [a, b] of [[.2, .36], [.5, .5], [.8, .4], [.36, .73], [.68, .8], [.72, .22]]) { const d = Math.hypot((x - a) * 1.4, y - b); if (d < .085) v = d < .05 ? .05 : .98; } return v; },
  layers: (x, y) => { const h = y * 9 + Math.sin(x * 4 + y * 3) * .7 + land(x * 3, y * 2) * 2.2, k = Math.floor(h), f = h - k; return ((k * 37) % 7) / 9 + f * .22; },
  fork: (x, y) => { const d = Math.abs(x - .5) < .035 && y > .52 ? 0 : Math.min(Math.abs((y - .52) + (x - .5) * 1.25) / 1.6 + (x < .5 ? 9 : 0), Math.abs((y - .52) - (x - .5) * 1.25) / 1.6 + (x > .5 ? 9 : 0)); return d < .032 && y < .56 || (Math.abs(x - .5) < .035 && y > .5) ? .96 : .12 + land(x * 5 + 2, y * 5) * .42; },
};
// A round-dot print screen turned 45 degrees.
const SIZE = 4096, wave = p => Float32Array.from({ length: SIZE }, (_, i) => Math.cos((i - SIZE / 2) * Math.PI / p) * .25);
const FINE = wave(3), WIDE = wave(3.4);
export function paint(cv, t = 0) {
  const kind = cv.dataset.art, r = cv.getBoundingClientRect(); if (!r.width) return;
  const dark = kind === 'land', px = dark ? 1.5 : Math.max(.75, 1 / Math.min(2, devicePixelRatio || 1)), w = Math.max(1, Math.round(r.width / px)), h = Math.max(1, Math.round(r.height / px)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext('2d'), im = c.createImageData(w, h), d = new Uint32Array(im.data.buffer), f = F[kind], A = dark ? 0xff1f2021 : 0xffccd3d6, Z = dark ? 0xff383c3d : 0xff444648, s = dark ? 6 : 2, gw = Math.ceil(w / s) + 2, gh = Math.ceil(h / s) + 2, g = new Float32Array(gw * gh), k = dark ? Math.max(w, h) : h, W = dark ? WIDE : FINE, H = SIZE / 2;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) g[j * gw + i] = f(i * s / k, j * s / k, t);
  for (let y = 0; y < h; y++) { const j = y / s | 0, v = y / s - j; for (let x = 0; x < w; x++) { const i = x / s | 0, u = x / s - i, o = j * gw + i, a = g[o] + (g[o + 1] - g[o]) * u, b = g[o + gw] + (g[o + gw + 1] - g[o + gw]) * u; d[y * w + x] = a + (b - a) * v > .5 + W[(x + y) % SIZE] + W[H + (x - y) % H] ? Z : A; } }
  c.putImageData(im, 0, 0);
}
let raf, last = 0; const still = matchMedia('(prefers-reduced-motion:reduce)');
export function start() { cancelAnimationFrame(raf); const all = [...document.querySelectorAll('canvas[data-art]')]; all.forEach(c => paint(c)); const live = all.find(c => c.dataset.art === 'land'); if (!live || still.matches) return; const t0 = performance.now(); const loop = n => { raf = requestAnimationFrame(loop); if (n - last < 90 || document.hidden) return; const r = live.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; last = n; paint(live, (n - t0) / 1000); }; raf = requestAnimationFrame(loop); }
