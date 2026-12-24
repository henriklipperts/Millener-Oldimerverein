/* Kontakt: Das Formular verschickt nichts selbst. Es öffnet das E-Mail-Programm mit fertigem Betreff und Text. */
(() => {
  const form = document.getElementById('briefForm');
  if (!form) return;
  const an = 'millener.oldtimer.verein@web.de';
  const hilfe = form.querySelector('.kt-hilfe');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const thema = d.get('Thema');
    const name = d.get('Name').trim();
    const text = d.get('Nachricht').trim();
    const leer = !name ? form.elements.Name : !text ? form.elements.Nachricht : null;
    if (leer) { leer.value = ''; leer.reportValidity(); return; }

    const inhalt = `${text}\n\nViele Grüße\n${name}`;
    location.href = `mailto:${an}?subject=${encodeURIComponent(`${thema} (${name})`)}&body=${encodeURIComponent(inhalt.replace(/\r?\n/g, '\r\n'))}`;

    hilfe.innerHTML = `<p><strong>Noch nicht abgeschickt.</strong> Bitte tippe in deinem E-Mail-Programm auf Senden. Es hat sich nichts geöffnet? Dann kopiere den Text und schicke ihn an <a href="mailto:${an}">${an}</a>.</p><button type="button" class="btn btn-primary btn-sm">Text kopieren</button>`;
    hilfe.hidden = false;
    const knopf = hilfe.querySelector('button');
    knopf.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(inhalt);
        knopf.textContent = 'Text ist kopiert';
      } catch {
        form.elements.Nachricht.focus();
        form.elements.Nachricht.select();
        knopf.textContent = 'Text ist markiert, bitte kopieren';
      }
    });
  });
})();
