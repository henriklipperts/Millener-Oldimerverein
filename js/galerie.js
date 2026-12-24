/* Galerie: Fotos fliegen beim Scrollen ein (--q), die Jahresleiste zeigt das aktuelle Jahr, ein Klick öffnet die Großansicht. */
{
const fotos = [...document.querySelectorAll('.gl-bild')], jahre = [...document.querySelectorAll('.gl-abschnitt')];
const leiste = document.querySelector('.gl-jahre div'), links = new Map([...leiste.children].map(a => [a.hash.slice(1), a]));
const bewegt = document.documentElement.classList.contains('v2-motion');
let wartet = false, jetzt = '';
const bild = () => {
  wartet = false; const h = innerHeight;
  if (bewegt) {
    const lagen = fotos.map(f => { let y = f.offsetTop, e = f.offsetParent; while (e) { y += e.offsetTop; e = e.offsetParent; } return y - scrollY; });
    fotos.forEach((f, i) => { if (lagen[i] < h * 1.3) f.style.setProperty('--q', (1 - (1 - Math.min(1, Math.max(0, (h * 1.02 - lagen[i]) / (h * .34)))) ** 3).toFixed(3)); });
  }
  let id = jahre[0].id; for (const j of jahre) if (j.getBoundingClientRect().top < h * .45) id = j.id;
  if (id !== jetzt) {
    links.get(jetzt)?.removeAttribute('aria-current'); jetzt = id; const a = links.get(id); a.setAttribute('aria-current', 'true');
    leiste.scrollTo({ left: a.offsetLeft - (leiste.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
  }
};
const los = () => { if (!wartet) { wartet = true; requestAnimationFrame(bild); } };
addEventListener('scroll', los, { passive: true }); addEventListener('resize', los); addEventListener('load', los); los();

/* Sprung zu einem Jahr: mit dem sanften Scrollen der Seite */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#2"]'), ziel = a && document.getElementById(a.hash.slice(1));
  if (!ziel || !window.v2Lenis) return;
  e.preventDefault(); history.replaceState(null, '', a.hash); window.v2Lenis.scrollTo(ziel, { offset: 40, duration: 1.1 });
});

/* Großansicht */
const pfeil = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, fenster = document.createElement('dialog');
fenster.className = 'gl-gross'; fenster.setAttribute('aria-label', 'Foto in groß');
fenster.innerHTML = `<figure><img alt=""><figcaption aria-live="polite"></figcaption></figure><button class="gl-zurueck" aria-label="Voriges Foto">${pfeil('M15 5l-7 7 7 7')}</button><button class="gl-vor" aria-label="Nächstes Foto">${pfeil('M9 5l7 7-7 7')}</button><button class="gl-zu" aria-label="Schließen">${pfeil('M6 6l12 12M18 6L6 18')}</button>`;
document.body.append(fenster);
const gross = fenster.querySelector('img'), text = fenster.querySelector('figcaption');
let nr = 0, startX = null;
const zeige = n => {
  nr = (n + fotos.length) % fotos.length; const f = fotos[nr], t = f.querySelector('img').alt, jahr = document.createElement('span');
  gross.src = f.href; gross.alt = t; jahr.textContent = f.parentElement.dataset.jahr; text.replaceChildren(t, jahr);
  new Image().src = fotos[(nr + 1) % fotos.length].href;
};
fotos.forEach((f, i) => f.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); zeige(i); fenster.showModal(); window.v2Lenis?.stop(); document.body.style.overflow = 'hidden'; }));
fenster.addEventListener('close', () => { document.body.style.overflow = ''; window.v2Lenis?.start(); gross.removeAttribute('src'); fotos[nr].focus({ preventScroll: true }); });
fenster.addEventListener('click', e => { const k = e.target.closest('button'); if (!k) { if (e.target !== gross) fenster.close(); } else if (k.className === 'gl-zu') fenster.close(); else zeige(nr + (k.className === 'gl-vor' ? 1 : -1)); });
fenster.addEventListener('keydown', e => { if (e.key === 'ArrowRight') zeige(nr + 1); if (e.key === 'ArrowLeft') zeige(nr - 1); });
fenster.addEventListener('touchstart', e => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
fenster.addEventListener('touchend', e => { if (startX === null) return; const w = e.changedTouches[0].clientX - startX; startX = null; if (Math.abs(w) > 50) zeige(nr + (w < 0 ? 1 : -1)); });
}
