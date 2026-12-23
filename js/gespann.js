/* Birgden: Der Lkw von 1949 zieht beim Scrollen mit seinen zwei Anhängern vorbei.
   Die Räder drehen sich genau so weit, wie das Gespann gerollt ist. */
if (document.documentElement.classList.contains('v2-motion')) {
  const $ = s => document.querySelector(s), ge = $('.ge'), stage = $('.ge-stage'), rig = $('.ge-rig'), back = $('.ge-back'), title = $('.ge-title'), end = $('.ge-end'), sign = $('.ge-sign');
  const wheels = [...document.querySelectorAll('.ge-rad')], planes = [...document.querySelectorAll('.ge-plane')];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const ramp = (p, a, b) => clamp((p - a) / (b - a)), smooth = t => t * t * (3 - 2 * t);
  let W, H, keys, rad, pan;
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    const r0 = rig.getBoundingClientRect().left, mid = planes.map(p => { const r = p.getBoundingClientRect(); return W / 2 - (r.left + r.width / 2 - r0); });
    const slow = Math.min(W * .05, 70), tall = W < H;
    /* Fortschritt und Lage des Gespanns: vor jeder Plane wird es langsam, damit man lesen kann */
    keys = [[0, W * (tall ? .3 : .47)], [.17, mid[0] + slow], [.29, mid[0] - slow], [.41, mid[1] + slow], [.54, mid[1] - slow], [.65, mid[2] + slow], [.77, mid[2] - slow], [.93, -rig.offsetWidth - W * .1]];
    rad = wheels.map(w => w.offsetWidth / 2 * +w.dataset.reifen); pan = Math.max(0, back.offsetWidth - W);
  }
  const at = p => {
    for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) {
      const [a, x] = keys[i - 1], [b, y] = keys[i], t = (p - a) / (b - a), lang = i % 2 === 0;
      /* zwischen den Halten beschleunigen und bremsen, im Halt gleichmäßig weiterrollen */
      return mix(x, y, lang ? t : i === 1 ? 1 - (1 - t) ** 2 * (1 - .0 * t) : i === keys.length - 1 ? t * t : smooth(t));
    }
    return keys[keys.length - 1][1];
  };
  let x0 = null;
  function draw(p, now, v) {
    const x = at(p); x0 ??= keys[0][1];
    const wackel = Math.min(1.2, Math.abs(v) * 1.6) * Math.sin(now / 34);
    rig.style.transform = `translate3d(${x.toFixed(2)}px,${wackel.toFixed(2)}px,0)`;
    wheels.forEach((w, i) => { w.style.transform = `rotate(${((x - x0) / rad[i] * 57.2958).toFixed(2)}deg)`; });
    back.style.transform = `translate3d(${(-pan * p).toFixed(2)}px,0,0)`;
    const t = 1 - smooth(ramp(p, .03, .1));
    title.style.opacity = t; title.style.transform = `translate3d(${((t - 1) * 60).toFixed(1)}px,0,0)`; title.style.visibility = t ? 'visible' : 'hidden';
    const s = 1 - (1 - ramp(p, .78, .95)) ** 2;
    sign.style.transform = `translate3d(${mix(W * 1.1 + 400, W < H ? (W - sign.offsetWidth) / 2 : W * .62, s).toFixed(1)}px,0,0)`;
    const q = smooth(ramp(p, .87, .95)); end.style.visibility = q ? 'visible' : 'hidden'; end.style.opacity = q; end.style.transform = `translate3d(0,${((1 - q) * 30).toFixed(1)}px,0)`;
  }
  let P = null, last = 0, X = 0;
  function loop(now) {
    const dt = Math.min(50, now - last || 16); last = now;
    const r = ge.getBoundingClientRect(), goal = clamp(-r.top / (r.height - H));
    if (r.bottom > -100) { P = P === null || Math.abs(goal - P) > .4 ? goal : mix(P, goal, 1 - Math.pow(.86, dt / 16.7)); const x = at(P); draw(P, now, (x - X) / dt); X = x; }
    requestAnimationFrame(loop);
  }
  const start = () => { measure(); requestAnimationFrame(loop); };
  addEventListener('resize', measure); back.complete ? start() : back.addEventListener('load', start, { once: true });
  addEventListener('load', measure);
}
