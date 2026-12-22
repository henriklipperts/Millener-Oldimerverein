# Millener Oldtimer Verein e.V. – Website

Statische Website (HTML, CSS, etwas JavaScript), veröffentlicht über GitHub Pages:
https://henriklipperts.github.io/Millener-Oldimerverein/

- Seiten: `*.html` im Hauptordner, Gestaltung: `css/style.css`, Skript: `js/main.js`
- Bilder: `assets/bild/` (`-s` = kleine Fassung, `-hoch` = Zuschnitt fürs Handy), Galerie: `assets/bild/g/`
- Schrift: Archivo, liegt lokal in `assets/schrift/` (OFL-Lizenz)

## Neuen Termin eintragen

In `termine.html` unter „Das steht an“ einen `<li class="termin">`-Block kopieren und Datum, Titel und Text ändern.
Die Startseite zeigt automatisch den nächsten Termin, vergangene Termine wandern von selbst in den Rückblick.

Lokal ansehen: `python3 -m http.server` im Ordner starten und http://localhost:8000 öffnen.
