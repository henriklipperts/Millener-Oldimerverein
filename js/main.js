/* Millener Oldtimer Verein. Die Seite funktioniert auch ohne dieses Skript. */
{
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
$$('[data-heute-jahr]').forEach(e => e.textContent = new Date().getFullYear());

/* Menü: öffnet von unten. Ohne Skript führt der Link zur Liste im Fuß. */
const menue = $('#menue');
if (menue) {
  $$('[data-menue]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); menue.showModal(); }));
  menue.addEventListener('click', e => { if (e.target === menue || e.target.closest('button, a')) menue.close(); });
}

/* Termine: Vergangenes wandert von selbst in den Rückblick */
const heute = new Date(); heute.setHours(0, 0, 0, 0);
const tag = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t); };
const kommende = doc => $$('.termin[data-datum]', doc)
  .filter(t => tag(t.dataset.ende || t.dataset.datum) >= heute)
  .sort((a, b) => tag(a.dataset.datum) - tag(b.dataset.datum));
const kommend = $('#kommend'), rueckblick = $('#rueckblick');
if (kommend && rueckblick) {
  $$('.termin', kommend).filter(t => tag(t.dataset.ende || t.dataset.datum) < heute)
    .forEach(t => { $('.werkzeug', t)?.remove(); rueckblick.append(t); });
  $('#keine').hidden = kommende(kommend).length > 0;
}
const noch = d => { const n = Math.round((tag(d) - heute) / 864e5); return n < 1 ? 'Heute' : n === 1 ? 'Morgen' : `In ${n} Tagen`; };

/* Startseite: nächster Termin kommt aus termine.html */
const naechster = $('#naechster');
if (naechster) {
  const zeige = d => { $('[data-noch]', naechster).textContent = noch(d); };
  if (tag(naechster.dataset.datum) >= heute) zeige(naechster.dataset.datum);
  fetch('termine.html').then(r => r.ok ? r.text() : Promise.reject()).then(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html'), t = kommende(doc)[0];
    if (!t) { naechster.hidden = true; return; }
    const d = tag(t.dataset.datum);
    $('[data-tag]', naechster).textContent = d.getDate();
    $('[data-monat]', naechster).textContent = 'Jan Feb Mär Apr Mai Jun Jul Aug Sep Okt Nov Dez'.split(' ')[d.getMonth()] + ' ' + d.getFullYear();
    $('[data-titel]', naechster).textContent = $('h3', t).textContent;
    $('[data-text]', naechster).textContent = $('p', t).textContent;
    const k = $('a[href$=".ics"]', t), knopf = $('[data-kalender]', naechster);
    knopf.hidden = !k; if (k) knopf.href = k.getAttribute('href');
    zeige(t.dataset.datum);
  }).catch(() => {});
}

/* Galerie: Jahresleiste folgt, Fotos öffnen groß und lassen sich wischen */
const jahre = $$('.jahr');
if (jahre.length && 'IntersectionObserver' in window) {
  const waechter = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) $$('.jahre a').forEach(a => a.classList.toggle('da', a.hash === '#' + e.target.id));
  }), { rootMargin: '-20% 0px -75%' });
  jahre.forEach(j => waechter.observe(j));
}
const links = $$('[data-foto]');
if (links.length && 'showModal' in HTMLDialogElement.prototype) {
  const x = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const schau = document.createElement('dialog');
  schau.className = 'schau'; schau.setAttribute('aria-label', 'Fotos ansehen');
  schau.innerHTML = `<header><span aria-live="polite"></span><button type="button" class="zu" aria-label="Schließen">${x('M5 5l14 14M19 5 5 19')}</button></header>
    <div class="band-fotos" tabindex="0" aria-label="Fotos, seitlich wischen"></div><p></p>
    <button type="button" class="pfeil zurueck" aria-label="Voriges Foto">${x('M15 5l-7 7 7 7')}</button><button type="button" class="pfeil vor" aria-label="Nächstes Foto">${x('M9 5l7 7-7 7')}</button>`;
  document.body.append(schau);
  const band = $('.band-fotos', schau), zaehler = $('header span', schau), text = $('p', schau);
  links.forEach(() => { const d = document.createElement('div'); d.append(new Image()); band.append(d); });
  let nr = -1;
  const lade = i => { const b = band.children[i]?.firstChild; if (b && !b.src) { b.alt = $('img', links[i]).alt; b.src = links[i].href; } };
  const stand = i => { if (i === nr || !links[i]) return; nr = i; [i, i + 1, i - 1].forEach(lade); zaehler.textContent = `${i + 1} von ${links.length}`; text.textContent = $('img', links[i]).alt; };
  const gehe = (i, sanft) => { if (links[i]) band.scrollTo({ left: i * band.clientWidth, behavior: sanft && !ruhig.matches ? 'smooth' : 'instant' }); };
  band.addEventListener('scroll', () => stand(Math.round(band.scrollLeft / band.clientWidth)), { passive: true });
  const auf = i => { schau.showModal(); document.documentElement.style.overflow = 'hidden'; history.pushState({ schau: 1 }, ''); nr = -1; gehe(i); stand(i); band.focus({ preventScroll: true }); };
  links.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); auf(i); }));
  schau.addEventListener('close', () => { document.documentElement.style.overflow = ''; links[nr]?.focus({ preventScroll: true }); links[nr]?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); if (history.state?.schau) history.back(); });
  addEventListener('popstate', () => { if (schau.open) schau.close(); });
  addEventListener('resize', () => { if (schau.open) gehe(nr); });
  $('.zu', schau).onclick = () => schau.close();
  $('.vor', schau).onclick = () => gehe(nr + 1, true); $('.zurueck', schau).onclick = () => gehe(nr - 1, true);
  schau.addEventListener('keydown', e => { const r = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (r) { e.preventDefault(); gehe(nr + r, true); } });
}

/* Kontakt: baut eine fertige E-Mail und öffnet das Mailprogramm */
const form = $('#nachricht');
if (form) {
  const wunsch = new URLSearchParams(location.search).get('thema');
  $$('[name=thema]', form).forEach(r => { if (r.dataset.kurz === wunsch) r.checked = true; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    location.href = `mailto:${form.dataset.an}?subject=${encodeURIComponent(d.get('thema') + ' (über die Website)')}&body=${encodeURIComponent(d.get('text') + '\n\nViele Grüße\n' + d.get('name'))}`;
    $('.meldung', form).textContent = 'Deine E-Mail ist vorbereitet. Schick sie jetzt in deinem Mailprogramm ab. Es ist nichts aufgegangen? Dann kopiere unten die Adresse.';
  });
  $('[data-kopieren]').addEventListener('click', async e => {
    try { await navigator.clipboard.writeText(form.dataset.an); e.currentTarget?.blur(); $('[data-kopiert]').textContent = 'Adresse kopiert.'; }
    catch { $('[data-kopiert]').textContent = form.dataset.an; }
  });
}
}
