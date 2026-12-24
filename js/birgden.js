/* Birgden: setzt je Abschnitt --p (Weg durchs Bild, 0 bis 1) und --r (Rest bis angekommen, 1 bis 0). */
if (document.documentElement.classList.contains('v2-motion')) {
  const klemm = t => Math.min(1, Math.max(0, t)), teile = [...document.querySelectorAll('[data-lauf]')];
  let wartet = false;
  const bild = () => {
    wartet = false; const h = innerHeight;
    const lagen = teile.map(e => e.getBoundingClientRect());
    teile.forEach((e, i) => {
      const r = lagen[i]; if (r.bottom < -200 || r.top > h + 200) return;
      e.style.setProperty('--p', klemm((h - r.top) / (h + r.height)).toFixed(4));
      e.style.setProperty('--r', ((1 - klemm((h - r.top) / (h * .72))) ** 1.7).toFixed(4));
    });
  };
  const los = () => { if (!wartet) { wartet = true; requestAnimationFrame(bild); } };
  addEventListener('scroll', los, { passive: true }); addEventListener('resize', los); addEventListener('load', los); los();
}
