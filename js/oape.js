/* Oape Poarte: Foto zoomt sanft, Karten kommen nacheinander, Abzüge stapeln sich. */
if (document.documentElement.classList.contains('v2-motion')) {
  const klemm = t => Math.min(1, Math.max(0, t)), aus = t => 1 - (1 - klemm(t)) ** 3;
  const auf = document.querySelector('.op-auf'), foto = auf.querySelector('img'), titel = auf.querySelector('.op-titel');
  const dich = document.querySelector('.op-dich'), karten = [...dich.querySelectorAll('.op-karten li')];
  const war = document.querySelector('.op-war'), fotos = [...war.querySelectorAll('.op-stapel li')];
  const DREH = [-2.5, 2, -1.2, 3, -2.8, 1.2], VERSATZ = [[-1, 1], [1.5, -1], [-1.5, -1.5], [1, 1.5], [-.5, 0], [0, -.5]];
  const lauf = e => { const r = e.getBoundingClientRect(); return klemm(-r.top / (r.height - innerHeight)); };
  const nah = e => { const r = e.getBoundingClientRect(); return r.bottom > -200 && r.top < innerHeight + 200; };
  let offen = false;
  const zeig = () => {
    offen = false;
    if (nah(auf)) { const p = lauf(auf); foto.style.transform = `scale(${1 + p * .22})`; titel.style.transform = `translateY(${p * -40}px)`; }
    if (nah(dich)) { const breit = innerWidth >= 900, p = lauf(dich); karten.forEach((k, i) => { const t = aus(breit ? (p - i * .27) / .26 + (i ? 0 : .35) : (innerHeight * .98 - k.parentNode.getBoundingClientRect().top - k.offsetTop + k.parentNode.offsetTop) / (innerHeight * .3)); k.style.opacity = t; k.style.transform = `translateY(${(1 - t) * (breit ? 140 : 60)}px)`; }); }
    if (nah(war)) { const p = lauf(war) * (fotos.length - .35); fotos.forEach((f, i) => { const t = i ? aus((p - i + .85) / .72) : 1; f.style.visibility = t ? 'visible' : 'hidden'; f.style.transform = `translate(${VERSATZ[i][0]}%, calc(${VERSATZ[i][1]}% + ${(1 - t) * 110}vh)) rotate(${DREH[i] + (1 - t) * (i % 2 ? 14 : -14)}deg)`; }); }
  };
  const melde = () => { if (!offen) { offen = true; requestAnimationFrame(zeig); } };
  addEventListener('scroll', melde, { passive: true }); addEventListener('resize', melde); zeig();
}
