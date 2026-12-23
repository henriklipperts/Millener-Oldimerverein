/* Oape Poarte: Beim Scrollen fährt der alte Feuerwehr-Ford durch Millen.
   An drei Abzweigungen wählt man links oder rechts, an fünf Stationen öffnen sich echte Fotos. */
import * as T from './vendor/three-teil.min.js';
import { ford, spiegelwelt } from './ford.js';
import { dorf, WEGE, rund, w } from './dorf.js';

const box = document.querySelector('.fa'), $ = (q, e = box) => e.querySelector(q), $$ = (q, e = box) => [...e.querySelectorAll(q)];
const mix = (a, b, t) => a + (b - a) * t, klemm = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t)), weich = t => (t = klemm(t), t * t * (3 - 2 * t)), rampe = (t, a, b) => weich((t - a) / (b - a));
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || !document.documentElement.classList.contains('v2-motion');

/* Ablauf: Länge je Abschnitt in Bildschirmhöhen, Summe bestimmt die Höhe in css/fahrt.css */
const PLAN = [['start', .5], ['fahr', .75], ['wahl', .5, 0], ['fahr', .6], ['halt', 1, 0], ['fahr', .5], ['halt', 1, 'treff'], ['fahr', .4], ['halt', 1, 'kirche'], ['fahr', .2], ['wahl', .5, 1], ['fahr', .7], ['halt', 1, 1], ['fahr', .75], ['wahl', .5, 2], ['fahr', .6], ['halt', 1, 2], ['fahr', .25], ['ende', 1.25]];
const SUMME = PLAN.reduce((a, p) => a + p[1], 0);
const WAHL = [['antik', 'saege'], ['falkner', 'schmied'], ['muehle', 'markt']], ECKE = [[1395, 1195], [940, 980], [840, 550]];
const HALTE = { antik: [1312, 1238], saege: [1215, 1106], treff: [1012, 1093], kirche: [965, 1019], falkner: [900, 676], schmied: [1128, 895], muehle: [698, 697], markt: [712, 439] };
/* Blick an den Stationen, im Rahmen des Autos: Kamera vor/rechts/hoch, Ziel vor/rechts/hoch */
const BLICK = { antik: [11, 3, 5.4, -1.5, -3, 1], saege: [11, -3, 5.4, -1, 3, 1], treff: [12.5, -.6, 4.8, -2, 1.8, 1], kirche: [18, -4, 8, -1, 4, 3], falkner: [11, 3, 5.2, -1, -3, 1.6], schmied: [11, -3, 5.2, -.5, 3.2, 1], muehle: [14, -4, 5.6, -1, 5, 2.2], markt: [12, 3.4, 6.4, -1, -4, .8] };

if (STILL) box.classList.add('still'); else starte().catch(e => { console.warn('3D nicht möglich', e); box.classList.add('still'); });

async function starte() {
  const buehne = $('.fa-buehne'), leinwand = $('canvas'), handy = Math.min(innerWidth, innerHeight) < 700;
  const r = new T.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.06; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  let dpr = Math.min(devicePixelRatio || 1, handy ? 1.6 : 1.75); r.setPixelRatio(dpr);
  const s = new T.Scene(), dunst = new T.Color('#f3e3c8'); s.background = dunst; s.fog = new T.Fog(dunst, 45, 150); s.environment = spiegelwelt(r); s.environmentIntensity = .72;
  await document.fonts?.load('600 60px Fraunces').catch(() => {});
  const auto = await ford({ klein: handy }), D = dorf({ klein: handy }); s.add(auto.auto, D.welt);
  const [[n0, n1], [m0, m1], [k0, k1]] = [['Antik', 'Baumsäge'], ['Falkner', 'Hufschmied'], ['Mühle', 'Flohmarkt']];
  D.schild(...w(1352, 1193), 1.02, n0, n1); D.schild(...w(990, 926), .56, m0, m1); D.schild(...w(790, 548), 1.35, k0, k1);
  const sonne = new T.DirectionalLight('#fff0d6', 2.8); sonne.castShadow = true; sonne.shadow.mapSize.setScalar(handy ? 1024 : 2048); sonne.shadow.normalBias = .04; s.add(sonne, sonne.target);
  const kam = new T.PerspectiveCamera(35, 1, .5, 700);

  /* Gefahrene Strecke als rote Punkte */
  const punktG = new T.CircleGeometry(.36, 16); punktG.rotateX(-Math.PI / 2); const punkte = new T.InstancedMesh(punktG, new T.MeshBasicMaterial({ color: '#c8261c' }), 260); punkte.frustumCulled = false; punkte.count = 0; s.add(punkte);

  /* ---------- Strecke ---------- */
  const wahl = [1, 0, 0]; let weg, marken;
  const baue = () => {
    const P = [...WEGE.start, ...WEGE.wahl1[wahl[0]], ...WEGE.mitte, ...WEGE.wahl2[wahl[1]], ...WEGE.dann, ...WEGE.wahl3[wahl[2]]], L = rund(P, 5), S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); weg = { L, S, ges: S[S.length - 1] };
    let ab = 0; const nah = (p, vor = 0) => { const [x, y] = w(...p); let m = 1e9, b = 0; for (let q = ab; q < Math.min(weg.ges, ab + 60); q += .25) { const o = an(q), d = Math.hypot(o[0] - x, o[1] - y); if (d < m) { m = d; b = q; } } return ab = b - vor; };
    const h = [], folge = PLAN.filter(p => p[0] === 'wahl' || p[0] === 'halt'); marken = [11]; ab = 11;
    folge.forEach(p => h.push(p[0] === 'wahl' ? nah(ECKE[p[2]], p[2] === 1 ? 2.2 : 7.5) : nah(HALTE[name(p)]))); marken.push(...h, Math.min(weg.ges - 3, h[h.length - 1] + 9));
  };
  const name = p => typeof p[2] === 'number' ? WAHL[p[2]][wahl[p[2]]] : p[2];
  function an(q) { const { L, S, ges } = weg; q = klemm(q, 0, ges); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m] <= q ? a = m : b = m; } const t = (q - S[a]) / (S[b] - S[a] || 1); return [mix(L[a][0], L[b][0], t), mix(L[a][1], L[b][1], t)]; }
  baue();

  /* ---------- Oberfläche ---------- */
  const titel = $('.fa-titel'), wahlen = $$('.fa-wahl'), karten = Object.fromEntries($$('.fa-station').map(k => [k.dataset.ort, k])), ende = $('.fa-ende'), stempel = $$('.fa-stempel li'), besucht = new Set(), zettel = $('.fa-stempel');
  Object.values(karten).forEach(k => { const f = $$('figure', k); k.fotos = f; const b = $('img', f[0]); [0, 1].forEach(i => { const h = document.createElement('span'), c = b.cloneNode(); h.className = 'fa-falz fa-falz-' + 'lr'[i]; c.alt = ''; c.setAttribute('aria-hidden', 'true'); h.append(c); f[0].append(h); k['h' + i] = h; }); });
  const setzeWahl = (i, q) => { if (wahl[i] !== q) { wahl[i] = q; baue(); } $$('button', wahlen[i]).forEach((b, k) => b.setAttribute('aria-pressed', k === q)); };
  const zuP = P => { const y = box.getBoundingClientRect().top + scrollY + P / SUMME * (box.offsetHeight - innerHeight); return y; };
  const roll = (P, sek) => { const y = zuP(P); window.v2Lenis ? window.v2Lenis.scrollTo(y, { duration: sek, easing: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2 }) : scrollTo({ top: y, behavior: 'smooth' }); };
  const beginn = i => PLAN.slice(0, i).reduce((a, p) => a + p[1], 0), iWahl = [2, 10, 14];
  wahlen.forEach((f, i) => { $$('button', f).forEach((b, q) => b.addEventListener('click', () => { setzeWahl(i, q); roll(beginn(iWahl[i] + 2) + .3, 3.4); })); setzeWahl(i, wahl[i]); });
  addEventListener('keydown', e => { if (offen < 0 || !['ArrowLeft', 'ArrowRight'].includes(e.key) || e.metaKey || e.altKey) return; e.preventDefault(); setzeWahl(offen, e.key === 'ArrowLeft' ? 0 : 1); });
  $('.fa-nochmal').addEventListener('click', () => { [0, 1, 2].forEach(i => setzeWahl(i, 1 - wahl[i])); stempel.forEach(l => { delete l.dataset.ort; l.textContent = ''; l.classList.remove('da'); }); const y = zuP(0); window.v2Lenis ? window.v2Lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); P = 0; });
  $('.fa-los').addEventListener('click', () => roll(beginn(2) + .2, 3));
  const tage = Math.ceil((new Date('2027-09-12T00:00:00+02:00') - Date.now()) / 864e5); if (tage > 0) $('.fa-tage').textContent = `Noch ${tage} Tage, dann gehen die Tore wieder auf.`;

  let B = 0, H = 0, hoch = false;
  const mass = () => { B = buehne.clientWidth; H = buehne.clientHeight; hoch = B < 900 && H > B; r.setPixelRatio(dpr); r.setSize(B, H, false); kam.aspect = B / H; kam.fov = hoch ? 46 : H < 520 ? 32 : 35; }; mass(); let mb = innerWidth; addEventListener('resize', () => { if (innerWidth !== mb || innerWidth > 900) { mb = innerWidth; mass(); } });

  let P = -1, offen = -1, vorher = 0, langsam = 0, bilder = 0, lenk = 0; const ka = new T.Vector3(), kb = new T.Vector3(), ha = new T.Vector3(), hb = new T.Vector3(), mm = new T.Matrix4(), nullp = new T.Vector3(), q0 = new T.Quaternion(), sk = new T.Vector3();
  const lage = q => { const v = an(q + 1.18), h = an(q - 1.18), l = Math.hypot(v[0] - h[0], v[1] - h[1]) || 1, f = [(v[0] - h[0]) / l, (v[1] - h[1]) / l]; return { x: (v[0] + h[0]) / 2, z: (v[1] + h[1]) / 2, f, ry: -Math.atan2(f[1], f[0]) }; };
  const imRahmen = (L, v, re, h, o) => o.set(L.x + L.f[0] * v - L.f[1] * re, h, L.z + L.f[1] * v + L.f[0] * re);
  /* Verfolgerkamera fährt selbst auf der Straße und kommt so nie in ein Haus */
  const folgen = (q, hoehe, o, z) => { const a = q - 12.5 < 0 ? (() => { const p = an(0), n = an(1); return [p[0] - (n[0] - p[0]) * (12.5 - q), p[1] - (n[1] - p[1]) * (12.5 - q)]; })() : an(q - 12.5), b = an(q + 4.5), c = an(q), l = Math.hypot(a[0] - c[0], a[1] - c[1]), k = Math.max(1, 12 / l); o.set(c[0] + (a[0] - c[0]) * k, hoehe, c[1] + (a[1] - c[1]) * k); z.set(b[0], .9, b[1]); };
  const kamera = (art, q, t, o, z) => { const L = lage(q);
    if (art === 'start') { const a = mix(-.55, -.2, t); imRahmen(L, 9.4 * Math.cos(a) * mix(1, .97, t), 9.4 * Math.sin(a), hoch ? 2.6 : 2.1, o); imRahmen(L, 0, 0, hoch ? 1.3 : 1.15, z); if (hoch) { o.x += (o.x - z.x) * .25; o.z += (o.z - z.z) * .25; } }
    else if (art === 'wahl') { folgen(q, 8.6, o, z); }
    else { const b = BLICK[art], k = hoch ? 1.08 : 1, a = (t - .5) * .16; imRahmen(L, b[0] * k * Math.cos(a) - b[1] * Math.sin(a), b[1] + b[0] * Math.sin(a), b[2] * k, o); imRahmen(L, b[3], b[4] * (hoch ? .72 : 1), b[5], z); } };

  function bild(t) {
    requestAnimationFrame(bild); const R = box.getBoundingClientRect(); if (R.bottom < 0 || R.top > innerHeight || document.hidden) { vorher = 0; return; }
    const dt = vorher ? Math.min(100, t - vorher) : 16; vorher = t;
    /* langsame Geräte: Auflösung stufenweise senken */
    if (dt > 26) langsam++; if (++bilder === 50) { if (langsam > 30 && dpr > .9) { dpr = Math.max(.85, dpr * .8); mass(); } bilder = langsam = 0; }
    const ziel = klemm(-R.top / (box.offsetHeight - innerHeight)) * SUMME; P = P < 0 ? ziel : mix(P, ziel, 1 - Math.pow(.88, dt / 16.7)); if (Math.abs(P - ziel) < .0005) P = ziel;
    let i = 0, a = 0; while (i < PLAN.length - 1 && P >= a + PLAN[i][1]) a += PLAN[i++][1]; const [art, len] = PLAN[i], u = klemm((P - a) / len), nr = PLAN.slice(0, i).filter(p => p[0] !== 'fahr').length;
    let q, stand = 0, gabel = 0, karte = null, kt = 0; offen = -1;
    const kn = p => p[0] === 'halt' ? name(p) : p[0];
    if (art === 'fahr') { const e = mix(u, weich(u), .75), v = marken[nr - 1], n = marken[nr]; q = mix(v, n, e); const vorA = kn(PLAN[i - 1]), nachA = kn(PLAN[i + 1]), wa = 1 - rampe(u, 0, .42), wb = nachA === 'ende' ? 0 : rampe(u, .52, 1); folgen(q, 6.7, ka, kb); if (wa > 0) { kamera(vorA, v, 1, ha, hb); ka.lerp(ha, wa); kb.lerp(hb, wa); ka.y += wa * (1 - wa) * 18; } if (wb > 0) { kamera(nachA, n, 0, ha, hb); ka.lerp(ha, wb); kb.lerp(hb, wb); ka.y += wb * (1 - wb) * 18; } stand = Math.max(PLAN[i - 1][0] === 'halt' ? wa : 0, PLAN[i + 1][0] === 'halt' ? wb : 0); gabel = Math.max(PLAN[i - 1][0] === 'wahl' ? wa : 0, PLAN[i + 1][0] === 'wahl' ? wb : 0); if (PLAN[i - 1][0] === 'start') stand = -wa; }
    /* beim Abbiegen zum Hufschmied am Kirchturm vorbei schauen */
    if (i === 11 && wahl[1]) { const L2 = lage(q), a2 = Math.sin(Math.PI * u) ** .7; ka.x += L2.f[1] * 6.5 * a2; ka.z -= L2.f[0] * 6.5 * a2; ka.y += 3.5 * a2; }
    if (art === 'ende') { q = marken[nr]; folgen(q, 6.7, ka, kb); }
    else if (art !== 'fahr') { q = marken[nr]; kamera(kn(PLAN[i]), q, u, ka, kb); if (art === 'halt') { stand = 1; karte = name(PLAN[i]); kt = u; } if (art === 'start') stand = -1; if (art === 'wahl') { offen = PLAN[i][2]; gabel = 1; } }
    const L = lage(q); let gross = 1, plan = 0;
    if (art === 'ende') { plan = rampe(u, 0, .62); const [mx, mz] = w(hoch ? 1165 : 1190, 850), hh = (hoch ? 345 : Math.max(180, 180 * 1.6 / kam.aspect)); ha.set(mx, hh, mz + hh * .34); hb.set(mx, 0, mz); const e = plan ** 1.6; ka.lerp(ha, e); kb.lerp(hb, plan); gross = mix(1, 4.2, rampe(u, .25, .75)); }

    const vor = lage(q + 1.6).ry, dr = Math.atan2(Math.sin(vor - L.ry), Math.cos(vor - L.ry)); lenk = mix(lenk, klemm(dr * 1.7, -.55, .55), .3);
    auto.auto.position.set(L.x, .03, L.z); auto.auto.rotation.y = L.ry; auto.auto.scale.setScalar(gross);
    let bl = 0; if (offen >= 0 || (PLAN[i - 1]?.[0] === 'wahl' && u < .4)) { const k = offen >= 0 ? offen : PLAN[i - 1][2]; bl = wahl[k] ? 1 : -1; } auto.stell({ s: q, lenkung: lenk, neigung: lenk * .05, blinker: bl, blaulicht: art === 'start' || art === 'ende', t });
    D.torStell(L.x, L.z, plan); D.leben(t);

    /* Bildmitte neben die Fotos rücken */
    const vx = hoch ? 0 : B * mix(0, stand > 0 ? .2 : -.17, Math.abs(stand)) + (art === 'ende' ? B * .17 * plan : 0), vy = (hoch ? H * (stand > 0 ? .235 * stand : art === 'ende' ? .17 * plan : -.10 * -stand) : 0) + gabel * H * (hoch ? .17 : .11); kam.setViewOffset(B, H, vx, vy, B, H); kam.near = mix(.5, 6, plan); kam.updateProjectionMatrix(); kam.position.copy(ka); kam.lookAt(kb);
    const weite = kam.position.y; const vorn = Math.max(0, -stand); s.fog.near = mix(45 + weite * 2.4, 13, vorn); s.fog.far = mix(150 + weite * 3.4, 74, vorn); const sr = mix(30, 100, plan); if (sonne.weite !== sr) { sonne.weite = sr; Object.assign(sonne.shadow.camera, { left: -sr, right: sr, top: sr, bottom: -sr, near: 1, far: 420 }); sonne.shadow.camera.updateProjectionMatrix(); }
    const zx = mix(L.x + (kb.x - ka.x) * .4, 0, plan), zz = mix(L.z + (kb.z - ka.z) * .4, 0, plan), ra = sr / (handy ? 512 : 1024) * 2, X = Math.round(zx / ra) * ra, Z = Math.round(zz / ra) * ra; sonne.target.position.set(X, 0, Z); sonne.position.set(X - 60, 105, Z + 52);
    /* gestrichelte Strecke hinter dem Auto */
    { const n = Math.min(260, Math.floor(q / 1.7)), gr = mix(.0001, hoch ? 4 : 2.3, plan); punkte.visible = plan > .02; if (punkte.visible) { punkte.count = n; for (let k = 0; k < n; k++) { const p = an(k * 1.7); mm.compose(nullp.set(p[0], .3 + plan * 1.4, p[1]), q0, sk.set(gr, 1, gr)); punkte.setMatrixAt(k, mm); } punkte.instanceMatrix.needsUpdate = true; } }
    r.render(s, kam);

    /* ---------- Texte und Fotos ---------- */
    const ts = art === 'start' ? 1 - rampe(u, .55, 1) : 0; titel.style.opacity = ts; titel.style.visibility = ts > .01 ? 'visible' : 'hidden'; titel.style.transform = `translateY(${(1 - ts) * -40}px)`;
    wahlen.forEach((f, k) => { const an2 = offen === k || (art === 'fahr' && PLAN[i + 1][0] === 'wahl' && PLAN[i + 1][2] === k && u > .8); f.classList.toggle('an', an2); f.inert = !an2; });
    for (const n in karten) { const k = karten[n], hier = n === karte; k.style.visibility = hier ? 'visible' : 'hidden'; k.inert = !hier; if (!hier) continue; if (kt > .2 && !stempel.some(l => l.dataset.ort === n)) { besucht.add(n); const li = stempel.find(l => !l.dataset.ort); if (li) { li.dataset.ort = n; li.textContent = k.dataset.kurz; li.classList.add('da'); } $('.fa-gesehen').innerHTML = besucht.size > 7 ? 'Du hast <strong>alle 8 Stationen</strong> gesehen. Bis bald in Millen.' : `Du hast <strong>${besucht.size} von 8 Stationen</strong> gesehen. Auf der anderen Strecke warten die übrigen.`; }
      const weg2 = rampe(kt, .9, 1), auf = rampe(kt, 0, .17); k.style.opacity = 1 - weg2; k.style.transform = `translateY(${weg2 * -50}px)`; const f = k.fotos; k.h0.style.transform = `rotateY(${(1 - auf) * 92}deg)`; k.h1.style.transform = `rotateY(${(1 - auf) * -92}deg)`; f[0].style.opacity = kt > .002 ? 1 : 0;
      [1, 2].forEach(j => { const e = rampe(kt, .14 + j * .19, .3 + j * .19), d = j === 1 ? 1 : -1; f[j].style.transform = `translate(${(1 - e) * 145}%, ${(1 - e) * 22 * d}%) rotate(${mix(d * 14, [0, 2.6, -2.2][j], e)}deg)`; f[j].style.visibility = e > 0 ? 'inherit' : 'hidden'; }); const tx = rampe(kt, .05, .18); k.text ??= $('.fa-text', k); k.text.style.opacity = tx; k.text.style.transform = `translateY(${(1 - tx) * 24}px)`; }
    const zs = P > .5 && plan < .3; zettel.classList.toggle('an', zs); const es = rampe(u, .55, .8) * (art === 'ende'); ende.style.opacity = es; ende.style.visibility = es > .01 ? 'visible' : 'hidden'; ende.style.transform = `translateY(${(1 - es) * 30}px)`;
  }
  requestAnimationFrame(bild); box.classList.add('bereit');
}
