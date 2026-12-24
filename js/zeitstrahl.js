/* Zeitstrahl: Der Ford fährt beim Scrollen den Weg herunter und hält bei "Heute".
   Vergangene Termine sind eingeklappt. Termine stehen in js/termine.js. */
if (document.querySelector('.zs')) {
const MON = ['JAN', 'FEB', 'MÄR', 'APR', 'MAI', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEZ'];

const $ = s => document.querySelector(s);
const tl = $('.zs'), list = $('#zsList'), tractor = $('#zsTractor'), svg = $('.zs-road');
const clipRect = svg.querySelector('#zsDriven rect');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const utc = d => Date.parse(d + 'T00:00:00Z');
const daysTo = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const berlin = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
const long = d => new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(utc(d));

const plate = t => {
  const [, m, d] = t.start.split('-').map(Number);
  const e = t.end && +t.end.split('-')[2];
  return `<time class="zs-plate" datetime="${t.start}">${d}.${e ? ` BIS ${e}.` : ''} ${MON[m - 1]}</time>`;
};
const when = (t, today) => {
  const n = daysTo(today, t.start);
  return n < 0 ? 'läuft gerade' : n === 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`;
};

const summary = (a, b) => [
  a ? (a === 1 ? 'Ein Termin liegt hinter uns' : `${a} Termine liegen hinter uns`) : '',
  b ? (b === 1 ? 'einer steht' : `${b} stehen`) + ' schon fest' : 'neue Termine folgen bald',
].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) + '.';

let today, geo, truckY = null;

function render() {
  const alle = [...TERMINE].sort((a, b) => a.start.localeCompare(b.start));
  const past = alle.filter(t => (t.end || t.start) < today);
  const soon = alle.filter(t => (t.end || t.start) >= today);
  let year = +today.slice(0, 4);
  const date = long(today).replace(', ', ',<br>');
  list.innerHTML =
    past.map((t, i) => `<li class="zs-past zs-ev"><div class="zs-item"><button type="button" id="zsT${i}" aria-expanded="false" aria-controls="zsF${i}">${plate(t)}<h3>${t.title}</h3><span class="zs-pm"></span></button>
      <div class="zs-fold" id="zsF${i}"><div><div class="zs-fold-in"><p>${t.text}</p><span class="zs-stamp">War schön</span></div></div></div></div></li>`).join('') +
    `<li class="zs-now" id="heute" aria-current="date"><div><h2>Heute</h2><p class="zs-date">${date}</p></div>
      <p class="zs-sum">${soon.length ? `<strong>${soon[0].title}<br>${when(soon[0], today)}</strong>` : ''}${summary(past.length, soon.length)}</p></li>` +
    soon.map((t, i) => {
      const y = +t.start.slice(0, 4), mark = y !== year ? `<li class="zs-year"><span>${year = y}</span></li>` : '';
      return `${mark}<li class="zs-soon zs-ev ${i % 2 ? '' : 'is-right'} ${i ? '' : 'is-next'}">
        ${t.img ? `<div class="zs-pic"><img src="${t.img}" alt="${t.alt}"></div>` : ''}
        <div class="zs-card zs-item"><div class="zs-top">${plate(t)}${y !== +today.slice(0, 4) ? `<span class="zs-yr">${y}</span>` : ''}<span class="zs-in">${when(t, today)}</span></div>
        <h3>${t.title}</h3><p>${t.text}</p>${t.more ? `<a class="zs-more" href="${t.more}">Mehr erfahren</a>` : ''}</div></li>`;
    }).join('') +
    `<li class="zs-end"><p>Weitere Termine folgen, sobald sie feststehen.</p></li>`;
  layout();
}

/* ---------- Weg berechnen: y -> Mitte und Spurweite ---------- */
function layout() {
  const box = tl.getBoundingClientRect(), W = tl.clientWidth, H = tl.offsetHeight;
  const wide = innerWidth >= 1000;
  const horizon = parseFloat(getComputedStyle(svg).getPropertyValue('--horizon')) ||
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--horizon'));
  const now = $('#heute').getBoundingClientRect(), nowTop = now.top - box.top;
  const park = nowTop + (wide ? 490 : 348);
  const pasts = [...list.querySelectorAll('.zs-past')];
  const first = pasts.length ? pasts[0].getBoundingClientRect().top - box.top : nowTop;
  const pad = list.getBoundingClientRect().left;
  const lane = wide ? W / 2 : pad + 46;
  // Stützpunkte: [y, x, Spurweite]
  const keys = wide
    ? [[horizon + 4, W * .5, 2], [first, lane, 58], [nowTop, lane, 72], [park, lane, 128], [park + 240, lane, 84], [H + 40, lane, 84]]
    : [[horizon + 4, W * .56, 1.5], [first + 10, lane, 27], [nowTop + 10, lane, 32], [park, pad + Math.min(118, W * .295), Math.min(62, W * .156)], [park + 105, lane, 36], [H + 40, lane, 36]];
  const at = y => {
    let i = 1; while (i < keys.length - 1 && y > keys[i][0]) i++;
    const a = keys[i - 1], b = keys[i], t = clamp((y - a[0]) / (b[0] - a[0]));
    const g = mix(a[2], b[2], i === 1 ? t * (.55 + .45 * t) : smooth(t));
    const sway = wide ? Math.sin((y - park) / 175) * 46 * clamp((y - horizon) / 260) * clamp(Math.abs(y - park) / 220) : Math.sin((y - park) / 120) * 5;
    return { x: mix(a[1], b[1], smooth(t)) + sway, g };
  };
  geo = { horizon: horizon + 4, park, at, wide };
  tl.style.setProperty('--today', park + 'px');

  const strip = (from, to, side) => {
    let l = '', r = '';
    for (let y = from; y <= to; y += 10) {
      const p = at(y), c = p.x + side * p.g / 2, w = p.g * .17;
      l += `L${(c - w).toFixed(1)} ${y.toFixed(1)}`; r = `L${(c + w).toFixed(1)} ${y.toFixed(1)}` + r;
    }
    return 'M' + (l + r).slice(1) + 'Z';
  };
  const tail = park - (wide ? 90 : 46); // Spur endet unter dem Ford
  const ribbon = strip(geo.horizon, tail, -1) + strip(geo.horizon, tail, 1);
  $('.zs-ribbon').setAttribute('d', ribbon); $('.zs-ribbon-on').setAttribute('d', ribbon);

  // Reifenprofil: Pfeilstollen entlang beider Spuren
  let d = '';
  for (const side of [-1, 1]) {
    for (let y = geo.horizon; y < tail;) {
      const p = at(y), n = at(y + 2), g = p.g, step = Math.max(2.5, g * .15);
      const dx = (n.x + side * n.g / 2) - (p.x + side * g / 2), len = Math.hypot(dx, 2);
      const tx = dx / len, ty = 2 / len, w = g * .16, h = g * .1, k = g * .065, cx = p.x + side * g / 2;
      const pt = (u, v) => `${(cx + ty * u + tx * v).toFixed(1)} ${(y - tx * u + ty * v).toFixed(1)}`;
      const gap = w * .14;
      d += `M${pt(-w, 0)}L${pt(-gap, h)}L${pt(-gap, h + k)}L${pt(-w, k)}ZM${pt(w, step * .5)}L${pt(gap, h + step * .5)}L${pt(gap, h + k + step * .5)}L${pt(w, k + step * .5)}Z`;
      y += step * ty;
    }
  }
  $('.zs-lugs').setAttribute('d', d);

  // Ab heute: noch nicht gefahren, nur gestrichelt
  const endEl = $('.zs-end').getBoundingClientRect(), stop = endEl.top - box.top + (wide ? 120 : 100);
  let a = '';
  for (const side of [-1, 1]) for (let y = park + 14, s = 'M'; y < stop; y += 10, s = 'L') { const p = at(y); a += `${s}${(p.x + side * p.g / 2).toFixed(1)} ${y}`; }
  $('.zs-ahead').setAttribute('d', a);

  // Verbindung vom Weg zum Termin
  let t = '';
  list.querySelectorAll('.zs-ev').forEach(li => {
    const pl = li.querySelector('.zs-past .zs-item, .zs-card') || li, r = li.getBoundingClientRect();
    const b = pl.offsetParent === li || pl === li ? pl : pl;
    const left = r.left + (li.classList.contains('zs-soon') && li.classList.contains('is-right') && wide ? r.width - b.offsetWidth : 0), w = b.offsetWidth;
    const y = r.top - box.top + (li.classList.contains('zs-past') ? 31 : wide ? r.height / 2 : li.querySelector('.zs-pic') ? li.querySelector('.zs-pic').offsetHeight + 40 : 40);
    const p = at(y), onLeft = left + w / 2 < p.x;
    const edge = onLeft ? left + w : left, from = p.x + (onLeft ? -1 : 1) * p.g * .74;
    if (Math.abs(edge - from) > 6 && onLeft === (edge < from)) t += `M${from.toFixed(1)} ${y.toFixed(1)}L${edge.toFixed(1)} ${y.toFixed(1)}`;
  });
  $('.zs-ties').setAttribute('d', t);
  list.querySelectorAll('.zs-year').forEach(li => {
    const r = li.getBoundingClientRect(); li.style.setProperty('--rx', (at(r.top - box.top + r.height / 2).x - W / 2).toFixed(1) + 'px');
  });
  frame(true);
}

/* ---------- Pro Bild: Ford, Spur, Karten ---------- */
let lastPuff = 0, busy = false;
function frame(force) {
  busy = false;
  if (!geo) return;
  const vh = innerHeight, top = tl.getBoundingClientRect().top;
  // Abschnitt weit außerhalb des Bildes: nichts zu tun
  if (force !== true && (top > vh * 1.5 || top + tl.offsetHeight < -vh * .5)) return;
  const goal = calm ? geo.park : clamp(vh * .64 - top, geo.horizon, geo.park);
  const before = truckY ?? goal;
  truckY = truckY === null || calm || Math.abs(goal - truckY) > vh * 1.5 ? goal : mix(truckY, goal, .16);
  if (Math.abs(goal - truckY) < .3) truckY = goal;
  const speed = truckY - before, p = geo.at(truckY);
  const full = tractor.offsetWidth, w = geo.wide ? p.g * 3.75 : p.g * (2.9 + .8 * clamp((p.g - 34) / 20));
  const s = w / full, h = tractor.offsetHeight;
  const rock = Math.sin(truckY / 9) * clamp(Math.abs(speed) / 9) * .9;
  tractor.style.transform = `translate3d(${(p.x - full / 2).toFixed(1)}px,${(truckY - h * .93).toFixed(1)}px,0) rotate(${rock.toFixed(2)}deg) scale(${s.toFixed(4)})`;
  tractor.style.visibility = 'visible';
  clipRect.setAttribute('height', Math.max(0, truckY - h * s * .27).toFixed(1));

  const t = performance.now();
  if (!calm && speed > .8 && s > .12 && t - lastPuff > 130) {
    lastPuff = t;
    const puff = document.createElement('i'); puff.className = 'zs-puff';
    puff.addEventListener('animationend', () => puff.remove());
    tractor.appendChild(puff);
  }
  if (!calm) {
    list.querySelectorAll('.zs-ev').forEach(li => {
      const r = li.getBoundingClientRect();
      li.style.setProperty('--q', smooth(clamp((vh * 1.0 - r.top) / (vh * .26))).toFixed(3));
      if (r.top < vh && r.bottom > 0) li.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(3));
    });
    const y = Math.max(0, -top);
    if (y < 1400) { $('.zs-sky').style.transform = `translate3d(0,${(y * .22).toFixed(1)}px,0)`; }
  }
  if (truckY !== goal) ask();
}
function ask() { if (!busy) { busy = true; requestAnimationFrame(frame); } }

/* ---------- Bedienung ---------- */
list.addEventListener('click', e => {
  const b = e.target.closest('.zs-past button'); if (!b) return;
  b.setAttribute('aria-expanded', b.closest('li').classList.toggle('is-open'));
});
$('.zs-jump').addEventListener('click', e => {
  e.preventDefault(); e.stopPropagation();
  const y = scrollY + tl.getBoundingClientRect().top + geo.park - innerHeight * .64;
  if (window.v2Lenis) window.v2Lenis.scrollTo(y, { duration: 2.4 }); else scrollTo(0, y);
});

addEventListener('scroll', ask, { passive: true });
today = berlin();
render();
const size = new ResizeObserver(() => layout());
size.observe(list); size.observe(document.body);
document.fonts?.ready.then(layout);
}
