/* Besucherzähler (GoatCounter, ohne Cookies).
   CODE ist der Kontoname des Vereins, also der Teil vor .goatcounter.com.
   Ist er leer, wird nichts gezählt und nichts übertragen. */
(() => {
  const CODE = 'henriklipperts';
  if (!CODE) return;
  window.goatcounter = { endpoint: `https://${CODE}.goatcounter.com/count` };
  const s = document.createElement('script');
  s.src = 'js/vendor/count.js';
  s.async = true;
  document.head.appendChild(s);
})();
