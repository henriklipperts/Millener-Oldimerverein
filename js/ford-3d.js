/* Ford zum Drehen: Das grosse Modell lädt erst, wenn jemand auf einen Knopf drückt. */
{
const f3 = document.getElementById('ford-3d'), $ = s => f3.querySelector(s);
const schalter = [...f3.querySelectorAll('.f3-leiste button')], grossKnopf = $('#f3-gross');
let start = null;

function lade() {
  return start ||= (f3.classList.add('laedt'), import(new URL('ford-3d/viewer.js', document.baseURI)).then(() => new Promise(ok => {
    const warte = () => f3.classList.contains('da') ? ok(true) : f3.classList.contains('fehler') ? ok(false) : setTimeout(warte, 60);
    warte();
  })).catch(e => { console.error(e); f3.classList.add('fehler'); return false; }));
}
$('.f3-start').addEventListener('click', () => lade().then(ok => ok && $('#f3-bild').focus({ preventScroll: true })));

// Knöpfe gehen auch schon vorher: erst laden, dann genau das tun, was gedrückt wurde
for (const b of schalter) b.addEventListener('click', e => {
  if (f3.classList.contains('da')) return;
  e.stopImmediatePropagation();
  lade().then(ok => ok && b.click());
}, true);

// Von der Startseite kommt man über #ford-drehen, dort wurde schon auf „in 3D ansehen“ gedrückt
const vonLink = () => { if (location.hash === '#ford-drehen') lade(); };
vonLink(); addEventListener('hashchange', vonLink);

// Gross ansehen
const gross = an => {
  f3.classList.toggle('f3-gross', an); document.body.style.overflow = an ? 'hidden' : '';
  grossKnopf.setAttribute('aria-label', an ? 'Schließen' : 'Groß ansehen'); grossKnopf.setAttribute('aria-expanded', an);
  const { Z, passend } = window.__ford; const vorher = passend();
  requestAnimationFrame(() => requestAnimationFrame(() => { const neu = passend(); Z.abst *= neu / vorher; }));
};
grossKnopf.addEventListener('click', () => gross(!f3.classList.contains('f3-gross')));
addEventListener('keydown', e => { if (e.key === 'Escape' && f3.classList.contains('f3-gross')) { gross(false); grossKnopf.focus(); } });
}
