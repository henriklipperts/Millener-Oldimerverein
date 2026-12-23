/* Oape Poarte: Beim Scrollen gehen die Hoftore auf und man geht hindurch.
   Jede Szene ist ein Bild mit ausgeschnittenem Tor, dahinter liegt die nächste Szene. */
{
const root = document.documentElement, tr = document.querySelector('.tr'), stage = document.querySelector('.tr-stage');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ramp = (p, a, b) => clamp((p - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);
/* Torflügel im Bild (quer 1360 x 768, hoch 784 x 1360): links, oben, rechts, unten */
const portrait = matchMedia('(max-width:899px) and (orientation:portrait)');
const scenes = [...document.querySelectorAll('.tr-scene')].map(el => ({
  el, quer: el.dataset.hole.split(',').map(Number), hoch: el.dataset.hoch.split(',').map(Number), l: el.querySelector('.tr-l'), r: el.querySelector('.tr-r'),
  box: el.querySelector('.tr-box'), dim: el.querySelector('.tr-dim'), glow: el.querySelector('.tr-glow'),
}));
const flags = [...document.querySelectorAll('.tr-flag')], years = [...document.querySelectorAll('.tr-years button')];
const N = scenes.length;

/* Tage bis zum nächsten Termin */
const cd = document.querySelector('[data-tage-bis]');
if (cd) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
  const n = Math.round((Date.parse(cd.dataset.tageBis) - Date.parse(today)) / 864e5);
  if (n >= 0) cd.textContent = n === 0 ? 'Heute ist es so weit' : n === 1 ? 'Morgen ist es so weit' : `Noch ${n} Tage`;
}

if (root.classList.contains('v2-motion')) {
let W, H;
function measure() {
  W = stage.clientWidth; H = stage.clientHeight;
  const [iw, ih] = portrait.matches ? [784, 1360] : [1360, 768];
  for (const s of scenes) {
    if (!s.l) { s.cx = W / 2; s.cy = H / 2; s.w = s.h = s.max = 1; continue; }
    const bw = s.box.offsetWidth, bh = s.box.offsetHeight, x0 = s.box.offsetLeft, y0 = s.box.offsetTop, [a, t, b, u] = portrait.matches ? s.hoch : s.quer;
    const L = x0 + a / iw * bw, R = x0 + b / iw * bw, T = y0 + t / ih * bh, B = y0 + u / ih * bh;
    s.cx = (L + R) / 2; s.cy = (T + B) / 2; s.w = (R - L) / W; s.h = (B - T) / H;
    s.max = Math.max(1 / s.w, 1 / s.h) * 1.12;
    if (s.glow) { s.glow.style.setProperty('--gx', (a + b) / 2 / iw * 100 + '%'); s.glow.style.setProperty('--gy', mix(t, u, .6) / ih * 100 + '%'); }
  }
}
/* u zählt die Tore: 0 bis 1 ist Tor 1, 1 bis 2 ist Tor 2 ... */
function draw(u, now, speed) {
  const cur = Math.min(N - 1, Math.floor(u)), f = u - cur;
  scenes.forEach((s, i) => { s.el.style.visibility = i === cur || (i === cur + 1 && f > .3) ? 'visible' : 'hidden'; });
  const s = scenes[cur], last = cur === N - 1;
  const open = last ? 0 : smooth(ramp(f, .32, .68)), z = last ? 0 : smooth(ramp(f, .42, 1));
  const zoom = last ? 1 + .07 * f : Math.pow(s.max, z), e = last ? 0 : smooth(clamp(z * 1.25));
  const px = mix(s.cx, W / 2, e), py = mix(s.cy, H / 2, e);
  s.el.style.transform = `translate3d(${(px - zoom * s.cx).toFixed(2)}px,${(py - zoom * s.cy).toFixed(2)}px,0) scale(${zoom.toFixed(4)})`;
  s.el.style.zIndex = 2; s.dim.style.opacity = 0;
  if (!last) {
    s.l.style.transform = `perspective(1500px) rotateY(${(open * 88).toFixed(2)}deg)`; s.r.style.transform = `perspective(1500px) rotateY(${(-open * 88).toFixed(2)}deg)`;
    s.l.style.filter = s.r.style.filter = `brightness(${(1 - open * .5).toFixed(2)})`;
    s.l.style.visibility = s.r.style.visibility = open > .985 ? 'hidden' : 'inherit';
    if (s.glow) s.glow.style.opacity = 1 - smooth(ramp(open, .06, .75));
    const n = scenes[cur + 1], need = Math.max(s.w, s.h), k = Math.min(1, need * (zoom * 1.02 + .16));
    n.el.style.transform = `translate3d(${(px - k * W / 2).toFixed(2)}px,${(py - k * H / 2).toFixed(2)}px,0) scale(${k.toFixed(4)})`;
    n.el.style.zIndex = 1; n.dim.style.opacity = (.72 * (1 - ramp(open, .15, 1))).toFixed(3);
    if (n.glow) n.glow.style.opacity = 1;
    if (n.l) n.l.style.transform = n.r.style.transform = 'none', n.l.style.filter = n.r.style.filter = 'none', n.l.style.visibility = n.r.style.visibility = 'inherit';
  }
  flags.forEach((el, i) => {
    const q = (i ? smooth(ramp(u, i - .13, i + .06)) : 1) * (i === N - 1 ? 1 : 1 - smooth(ramp(u, i + .3, i + .46)));
    el.style.visibility = q > .004 ? 'visible' : 'hidden';
    el.style.transform = `translate3d(0,${((q - 1) * 104).toFixed(2)}%,0) rotate(${(Math.sin(now / 1500 + i) * .35 + clamp(speed * 26, -1.6, 1.6)).toFixed(3)}deg)`;
  });
  const y = Math.min(N - 2, Math.round(u - .05));
  years.forEach((b, i) => { if (i + 1 === y) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
}
let P = null, last = 0;
function loop(now) {
  const dt = Math.min(50, now - last || 16); last = now;
  const r = tr.getBoundingClientRect(), goal = clamp(-r.top / (r.height - H));
  if (r.bottom > -100) {
    const b = P ?? goal; P = P === null || Math.abs(goal - P) > .4 ? goal : mix(P, goal, 1 - Math.pow(.86, dt / 16.7));
    draw(P * (N - .05), now, (P - b) / dt * 1000);
  }
  requestAnimationFrame(loop);
}
years.forEach((b, i) => b.addEventListener('click', () => {
  const y = scrollY + tr.getBoundingClientRect().top + (tr.offsetHeight - H) * (i + 1.14) / (N - .05);
  if (window.v2Lenis) window.v2Lenis.scrollTo(y, { duration: 2.2 }); else scrollTo(0, y);
}));
measure(); addEventListener('resize', measure);
requestAnimationFrame(loop);
}
}
