/* Oape Poarte: ergänzt js/v2.js um den Countdown und die Jahresliste. */
{
const tage = Math.ceil((new Date('2027-09-12T00:00:00+02:00') - Date.now()) / 864e5), pille = document.querySelector('.op-tage');
if (!pille); else if (tage > 0) pille.textContent = tage === 1 ? 'Morgen' : `in ${tage} Tagen`; else pille.hidden = true;

if (document.documentElement.classList.contains('v2-motion')) {
  const zeilen = [...document.querySelectorAll('.op-liste li')];
  let wartet = false;
  const bild = () => {
    wartet = false;
    for (const z of zeilen) { const t = z.offsetParent && z.getBoundingClientRect().top; if (t < innerHeight * 1.2) z.style.setProperty('--q', (1 - (1 - Math.min(1, Math.max(0, (innerHeight * .97 - t) / (innerHeight * .3)))) ** 3).toFixed(3)); }
  };
  const los = () => { if (!wartet) { wartet = true; requestAnimationFrame(bild); } };
  addEventListener('scroll', los, { passive: true }); addEventListener('resize', los); los();
}
}
