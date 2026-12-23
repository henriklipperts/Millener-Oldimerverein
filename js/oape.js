/* Oape Poarte: ergänzt js/v2.js um die drei Schritte und die Jahresliste. */
{
const tage = Math.ceil((new Date('2027-09-12T00:00:00+02:00') - Date.now()) / 864e5), pille = document.querySelector('.op-tage');
if (tage > 0) pille.textContent = tage === 1 ? 'Morgen' : `in ${tage} Tagen`; else pille.hidden = true;

if (document.documentElement.classList.contains('v2-motion')) {
  const klemm = t => Math.min(1, Math.max(0, t)), aus = t => 1 - (1 - klemm(t)) ** 3, weich = t => (t = klemm(t), t * t * (3 - 2 * t));
  const dich = document.querySelector('.op-dich'), fotos = [...dich.querySelectorAll('.op-fotos img')], texte = [...dich.querySelectorAll('.op-texte > div')], rail = [...dich.querySelectorAll('.op-rail li')];
  const zeilen = [...document.querySelectorAll('.op-liste li')], N = fotos.length;
  let P = -1, letzte = 0, laeuft = false;
  const bild = zeit => {
    const dt = letzte ? Math.min(60, zeit - letzte) : 16; letzte = zeit;
    const r = dich.getBoundingClientRect(), h = innerHeight, ziel = klemm(-r.top / (r.height - h)) * N, vor = klemm((h - r.top) / (h * .85));
    if (P < 0) P = ziel; P += (ziel - P) * (1 - Math.pow(.86, dt / 16.7)); if (Math.abs(ziel - P) < .0008) P = ziel;
    if (r.bottom > -100 && r.top < h + 100) {
      /* jedes neue Foto fliegt gedreht herein und legt sich über das alte */
      fotos.forEach((f, i) => { const t = i ? aus((P - i + .3) / .5) : aus(vor), danach = weich((P - i - .7) / .5), k = 1 - t;
        f.style.transform = `perspective(1200px) translate3d(${k * 34 - danach * 3}%, ${k * 85 - danach * 4}%, 0) rotateY(${k * -20}deg) rotateZ(${k * 9 - danach * 2.4}deg) scale(${.8 + t * .2 - danach * .07})`;
        f.style.opacity = i ? klemm(t * 5) : .2 + t * .8; f.style.filter = danach ? `brightness(${1 - danach * .25})` : ''; });
      texte.forEach((e, i) => { const rein = i ? weich((P - i + .06) / .2) : 1, raus = i < N - 1 ? weich((P - i - .78) / .16) : 0; e.style.opacity = rein * (1 - raus); e.style.transform = `translate3d(0, ${(1 - rein) * 34 - raus * 34}px, 0)`; });
      rail.forEach((e, i) => { e.style.setProperty('--v', klemm(P - i).toFixed(3)); e.classList.toggle('an', P >= i && (P < i + 1 || i === N - 1)); });
    }
    zeilen.forEach(z => { const t = z.getBoundingClientRect().top; if (t < h * 1.2) z.style.setProperty('--q', aus((h * .97 - t) / (h * .3)).toFixed(3)); });
    if (P !== ziel) requestAnimationFrame(bild); else { laeuft = false; letzte = 0; }
  };
  const los = () => { if (!laeuft) { laeuft = true; requestAnimationFrame(bild); } };
  addEventListener('scroll', los, { passive: true }); addEventListener('resize', los); los();
}
}
