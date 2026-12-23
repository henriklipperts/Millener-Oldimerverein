/* ============================================================
   Alle Termine des Vereins. Nur hier eintragen: Startseite und
   Termine-Seite lesen beide diese Liste.

   Neuer Termin: eine Zeile kopieren und anpassen.
     start  Datum (JJJJ-MM-TT)
     end    letzter Tag, nur bei mehrtägigen Terminen
     title  Name
     text   kurzer Satz mit Uhrzeit und Ort
     more   Unterseite, falls es eine gibt
     img    Foto, falls es eines gibt (alt = Bildbeschreibung)
   Reihenfolge ist egal. Was vorbei ist, erkennt die Seite selbst.
   ============================================================ */
const TERMINE = [
  { start: '2026-01-17', title: 'Jahreshauptversammlung', text: '20:00 Uhr. Die jährliche Mitgliederversammlung des Millener Oldtimer Verein.' },
  { start: '2026-03-15', title: 'Krombroodrapen Sittard', text: '12:00 Uhr, Treffpunkt Schützenheim. Gemeinsame Anfahrt zum Fest in Sittard (NL).' },
  { start: '2026-05-04', title: 'Traktorsegnung', text: '10:00 Uhr, Kirchplatz Millen, anschließend Frühschoppen.' },
  { start: '2026-05-10', title: 'MOT Montfort Oldtimertreffen (NL)', text: 'Gemeinsame Fahrt zum Oldtimertreffen in Montfort, Niederlande.' },
  { start: '2026-05-24', end: '2026-05-25', title: 'Oldtimertreffen Tüddern', text: 'Zwei Tage historische Landtechnik am Bauernmuseum Tüddern.' },
  { start: '2026-06-21', title: 'Oldtimertreffen Hillensberg', text: 'Treffen der Oldtimerfreunde Hillensberg, traditionell mit vielen Vorführungen.' },
  { start: '2026-08-02', title: 'Oude Ambachten Einighausen', text: 'Traditionelles Handwerk und historische Technik bei unseren Nachbarn in Einighausen (NL).' },
  { start: '2026-08-15', end: '2026-08-16', title: 'Lipperts Nutzfahrzeugtreffen', text: 'Unser großes Treffen für historische Lkw und Nutzfahrzeuge in Birgden.', more: 'nutzfahrzeugtreffen-birgden.html' },
  { start: '2026-08-28', title: 'Musical II', text: 'Geselliger Vereinsabend.' },
  { start: '2026-09-12', title: 'Orts-Turnier Schießen', text: 'Ab 18:00 Uhr im Schützenheim Millen.' },
  { start: '2026-10-16', title: 'Oktoberfest Parade Sittard', text: 'Umzug durch Sittard (NL) mit historischen Fahrzeugen.' },
  { start: '2026-10-31', title: 'Abdieselfest', text: 'Saisonabschluss mit der ganzen Vereinsfamilie im Schützenheim Millen.' },
  { start: '2027-09-12', title: 'Oape Poarte', text: 'Tag der offenen Tore in Millen, mit Oldtimertreffen des Millener Oldtimer Verein mitten im historischen Ortskern.', img: 'assets/img/oape-poarte-umzug.jpg', alt: 'Historische Traktoren auf der Straße im Ortskern', more: 'oape-poarte.html' },
];
