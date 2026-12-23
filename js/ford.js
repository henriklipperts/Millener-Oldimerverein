/* Ford Taunus Transit, Baujahr 1963, Freiwillige Feuerwehr Millen: das Gründungsfahrzeug des Vereins.
   Nachgebaut nach Fotos. Maße in Metern, vorne ist +x, oben ist +y, rechte Fahrzeugseite ist +z. */
import * as T from './vendor/three-teil.min.js';

const mix = (a, b, t) => a + (b - a) * t;
const tab = (T2, y) => { let i = 1; while (i < T2.length - 1 && T2[i][0] < y) i++; const [a, u] = T2[i - 1], [b, v] = T2[i]; let t = Math.min(1, Math.max(0, (y - a) / (b - a))); return mix(u, v, t); };
/* weiche Kurve durch die Stützpunkte */
const kurve = P => y => { let i = 1; while (i < P.length - 1 && P[i][0] < y) i++; const p0 = P[Math.max(0, i - 2)], p1 = P[i - 1], p2 = P[i], p3 = P[Math.min(P.length - 1, i + 1)];
  const h = p2[0] - p1[0], t = Math.min(1, Math.max(0, (y - p1[0]) / h)), m1 = (p2[1] - p0[1]) / (p2[0] - p0[0] || 1) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0] || 1) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2; };
const XF = kurve([[.30, 2.06], [.5, 2.15], [.75, 2.19], [.98, 2.15], [1.13, 2.05], [1.2, 1.99], [1.45, 1.80], [1.70, 1.57], [1.80, 1.44]]);
const WB = kurve([[.30, .80], [.5, .865], [.8, .885], [1.05, .875], [1.16, .855], [1.45, .80], [1.70, .745], [1.80, .71]]);
const XR = kurve([[.30, -2.08], [.5, -2.14], [.9, -2.16], [1.2, -2.13], [1.6, -2.05], [1.80, -1.98]]);
const RF = kurve([[.30, .72], [.8, .74], [1.15, .72], [1.8, .52]]);
const NF = 2.35, NR = 3.4, ACHSE_V = 1.16, ACHSE_H = -1.2, RAD = .325;

/* Umriss in Höhe y, eingerückt um d: Punkte von hinten Mitte über die rechte Seite nach vorn Mitte */
function umriss(y, d, n) {
  const xf = XF(y) - d, xr = XR(y) + d, w = Math.max(.002, WB(y) - d), rf = RF(y), rr = .26, P = [];
  for (let i = 0; i <= n[0]; i++) { const a = i / n[0] * Math.PI / 2; P.push([xr + rr - rr * Math.cos(a) ** (2 / NR), w * Math.sin(a) ** (2 / NR)]); }
  for (let i = 1; i < n[1]; i++) P.push([mix(xr + rr, xf - rf, i / n[1]), w]);
  for (let i = 0; i <= n[2]; i++) { const a = i / n[2] * Math.PI / 2; P.push([xf - rf + rf * Math.sin(a) ** (2 / NF), w * Math.cos(a) ** (2 / NF)]); }
  return P;
}
export const frontX = (y, z) => { const q = Math.min(1, Math.abs(z) / WB(y)); return XF(y) - RF(y) * (1 - (1 - q ** NF) ** (1 / NF)); };

/* ---------- Lack, Fenster, Schrift ---------- */
const TW = 2048, TH = 2048, RH = 680, SX = TW / 4.6, SY = RH / 1.86;   /* drei Streifen: rechts, links, vorn und hinten */
function bilder(klein) {
  const mk = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return c; };
  const C = mk(), B = mk(), G = mk(), c = C.getContext('2d'), b = B.getContext('2d'), g = G.getContext('2d');
  c.fillStyle = '#b90f0c'; c.fillRect(0, 0, TW, TH); b.fillStyle = '#808080'; b.fillRect(0, 0, TW, TH); g.fillStyle = 'rgb(0,72,0)'; g.fillRect(0, 0, TW, TH);
  const beide = f => { [c, b, g].forEach(f); };
  /* Pfad aus Punkten mit runden Ecken */
  const poly = (q, P, r) => { q.beginPath(); const n = P.length; for (let i = 0; i < n; i++) { const p = P[i], a = P[(i + n - 1) % n], s = [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2]; if (!i) q.moveTo(...s); q.arcTo(p[0], p[1], P[(i + 1) % n][0], P[(i + 1) % n][1], r); } q.closePath(); };
  const seite = (row, dir) => {
    const X = x => dir > 0 ? (x + 2.3) * SX : TW - (x + 2.3) * SX, Y = y => row * RH + RH - (y - .22) * SY, map = P => P.map(([x, y]) => [X(x), Y(y)]);
    const linie = (P, w = 4) => { const Q = map(P); [[c, '#5e0605', w], [b, '#202020', w + 2]].forEach(([q, f, l]) => { q.strokeStyle = f; q.lineWidth = l; q.lineJoin = 'round'; q.beginPath(); Q.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.stroke(); }); };
    const fenster = (P, r = 26) => {
      const Q = map(P); poly(c, Q, r); c.strokeStyle = '#0c0c0d'; c.lineWidth = 17; c.stroke(); c.strokeStyle = '#c9ccd0'; c.lineWidth = 4; c.stroke();
      const v = c.createLinearGradient(0, Y(1.72), 0, Y(1.15)); v.addColorStop(0, '#56636b'); v.addColorStop(.45, '#26303a'); v.addColorStop(1, '#10151a'); c.fillStyle = v; c.fill();
      poly(b, Q, r); b.fillStyle = '#5a5a5a'; b.fill(); poly(g, Q, r); g.fillStyle = 'rgb(0,12,60)'; g.fill();
    };
    /* Sicke an der Gürtellinie und Rippen am Schweller */
    [[1.135, 6]].forEach(([y, w]) => linie([[-2.2, y], [1.95, y + .005]], w - 2));
    for (let i = 0; i < 5; i++) { const y = .36 + i * .034; [[-.80, .74]].forEach(([p, q]) => { b.strokeStyle = '#d8d8d8'; b.lineWidth = 7; b.beginPath(); b.moveTo(X(p), Y(y)); b.lineTo(X(q), Y(y)); b.stroke(); c.strokeStyle = 'rgba(70,4,4,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(p), Y(y - .017)); c.lineTo(X(q), Y(y - .017)); c.stroke(); }); }
    /* Vordertür */
    linie([[.50, .40], [.50, 1.74], [1.28, 1.74], [1.60, 1.16], [1.60, .86]]); linie([[.50, .40], [.72, .40]]);
    fenster([[.58, 1.21], [.58, 1.665], [1.20, 1.665], [1.45, 1.21]]);
    c.strokeStyle = '#b9bcc0'; c.lineWidth = 9; c.beginPath(); c.moveTo(X(1.13), Y(1.215)); c.lineTo(X(1.05), Y(1.66)); c.stroke();
    /* Frontscheibe läuft um die Ecke */
    { const Q = map([[1.76, 1.20], [1.475, 1.70], [2.3, 1.70], [2.4, 1.20]]); poly(c, Q, 30); c.strokeStyle = '#0c0c0d'; c.lineWidth = 20; c.stroke(); const v = c.createLinearGradient(0, Y(1.7), 0, Y(1.2)); v.addColorStop(0, '#5d6a72'); v.addColorStop(1, '#151b20'); c.fillStyle = v; c.fill(); poly(g, Q, 30); g.fillStyle = 'rgb(0,10,60)'; g.fill(); }
    if (dir > 0) { /* rechts: zweite Tür mit Schiebefenster */
      linie([[-.42, .40], [-.42, 1.74], [.50, 1.74]]); fenster([[-.34, 1.23], [-.34, 1.655], [.40, 1.655], [.40, 1.23]], 34);
      c.strokeStyle = '#d5d8db'; c.lineWidth = 11; poly(c, map([[-.34, 1.23], [-.34, 1.655], [.40, 1.655], [.40, 1.23]]), 34); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(X(.03), Y(1.235)); c.lineTo(X(.03), Y(1.65)); c.stroke();
    } else linie([[-.42, 1.15], [-.42, .60]], 3);
    /* Lüftungsschlitze hinten */
    for (let i = 0; i < 4; i++) { c.fillStyle = '#3d0403'; c.fillRect(Math.min(X(-1.92), X(-1.70)), Y(1.64 - i * .035), .22 * SX, 5); b.fillStyle = '#202020'; b.fillRect(Math.min(X(-1.92), X(-1.70)), Y(1.64 - i * .035), .22 * SX, 6); }
    /* Griffe */
    [[.60, 1.065], ...(dir > 0 ? [[-.32, 1.03]] : [])].forEach(([x, y]) => { c.fillStyle = '#dfe3e6'; c.beginPath(); c.roundRect(X(x) - 30, Y(y) - 7, 60, 14, 7); c.fill(); b.fillStyle = '#fff'; b.beginPath(); b.roundRect(X(x) - 30, Y(y) - 7, 60, 14, 7); b.fill(); });
    /* Schrift auf der Tür */
    const tx = X(1.06), ty = Y(.36), R2 = 300; c.fillStyle = '#e9e6e0'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '54px FordFraktur, serif';
    const txt = 'Freiw. Feuerwehr', br = [...txt].map(z => c.measureText(z).width), ges = br.reduce((a, q) => a + q, 0); let a = -ges / 2 / R2;
    [...txt].forEach((z, i) => { const m = a + br[i] / 2 / R2; c.save(); c.translate(tx + Math.sin(m) * R2, ty - Math.cos(m) * R2 + 50); c.rotate(m); c.fillText(z, 0, 0); c.restore(); a += br[i] / R2; });
    c.font = '56px FordFraktur, serif'; c.fillText('Millen', tx, ty - R2 + 112);
    /* Notrufschild */
    const nx = X(dir > 0 ? -1.13 : -.98), ny = Y(1.47); c.strokeStyle = '#f2efe9'; c.lineWidth = 7; c.strokeRect(nx - 104, ny - 66, 208, 132); c.fillStyle = '#f2efe9'; c.font = '700 40px "Source Sans 3", Arial, sans-serif'; c.fillText('Feuer-Unfall', nx, ny - 8, 188); c.font = '700 44px "Source Sans 3", Arial, sans-serif'; c.fillText('Notruf 112', nx, ny + 44, 188);
    /* Bachert-Schriftzug und Reifendruck */
    c.font = 'italic 700 34px Georgia, serif'; c.fillText('Bachert', X(-.70), Y(.62)); c.font = '600 20px Arial'; c.fillText('2,5 atü', X(1.16), Y(.785));
    /* Radhäuser ausschneiden */
    [ACHSE_V, ACHSE_H].forEach(x => { c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(X(x), Y(.345), .405 * SX, (x > 0 ? .415 : .36) * SY, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; });
  };
  seite(0, 1); seite(1, -1);
  /* vorn */
  const FX = z => 512 + z * SX, FY = y => 2 * RH + RH - (y - .22) * SY;
  { const Q = [[-1.2, 1.20], [-1.2, 1.70], [1.2, 1.70], [1.2, 1.20]].map(([z, y]) => [FX(z), FY(y)]); c.save(); c.beginPath(); c.rect(0, 2 * RH, 1024, RH); c.clip();
    c.beginPath(); c.moveTo(...Q[0]); c.lineTo(...Q[1]); c.lineTo(...Q[2]); c.lineTo(...Q[3]); c.closePath(); c.strokeStyle = '#0c0c0d'; c.lineWidth = 20; c.stroke();
    const v = c.createLinearGradient(0, FY(1.7), 0, FY(1.2)); v.addColorStop(0, '#6b7981'); v.addColorStop(.35, '#36424b'); v.addColorStop(1, '#141a1f'); c.fillStyle = v; c.fill();
    /* Sitze und Lenkrad schemenhaft */
    c.strokeStyle = 'rgba(8,8,10,.75)'; c.lineWidth = 9; c.beginPath(); c.ellipse(FX(-.36), FY(1.25), 78, 52, 0, 0, 7); c.stroke(); c.fillStyle = 'rgba(8,8,10,.4)'; [-.36, .36].forEach(z => { c.beginPath(); c.roundRect(FX(z) - 100, FY(1.44), 200, 120, 30); c.fill(); });
    c.restore(); g.fillStyle = 'rgb(0,10,60)'; g.fillRect(0, FY(1.70), 1024, FY(1.20) - FY(1.70)); }
  c.strokeStyle = '#c9ccd0'; c.lineWidth = 5; c.beginPath(); c.moveTo(FX(-.7), FY(1.13)); c.quadraticCurveTo(FX(0), FY(1.10), FX(.7), FY(1.13)); c.stroke();
  c.fillStyle = '#e4e7ea'; c.font = '700 40px Arial'; c.textAlign = 'center'; [...'FORD'].forEach((z, i) => c.fillText(z, FX(-.255 + i * .17), FY(.955)));
  c.fillStyle = '#e8c65a'; c.beginPath(); c.moveTo(FX(-.05), FY(1.085)); c.lineTo(FX(.05), FY(1.085)); c.lineTo(FX(.04), FY(1.02)); c.lineTo(FX(0), FY(.995)); c.lineTo(FX(-.04), FY(1.02)); c.fill();
  /* hinten: zwei Türen, Fenster, Rücklichter */
  const HX = z => 1536 + z * SX;
  c.strokeStyle = '#5e0605'; c.lineWidth = 5; c.beginPath(); c.moveTo(HX(0), FY(.42)); c.lineTo(HX(0), FY(1.76)); c.moveTo(HX(-.62), FY(.42)); c.lineTo(HX(-.58), FY(1.76)); c.moveTo(HX(.62), FY(.42)); c.lineTo(HX(.58), FY(1.76)); c.moveTo(HX(-.62), FY(.42)); c.lineTo(HX(.62), FY(.42)); c.stroke();
  [-.29, .29].forEach(z => { const P = [[HX(z - .22), FY(1.25)], [HX(z - .20), FY(1.62)], [HX(z + .20), FY(1.62)], [HX(z + .22), FY(1.25)]]; poly(c, P, 28); c.strokeStyle = '#0c0c0d'; c.lineWidth = 16; c.stroke(); c.fillStyle = '#1b232a'; c.fill(); poly(g, P, 28); g.fillStyle = 'rgb(0,12,60)'; g.fill(); });
  [-.72, .72].forEach(z => { c.fillStyle = '#ff5a3a'; c.beginPath(); c.roundRect(HX(z) - 18, FY(.92), 36, 74, 16); c.fill(); });
  c.fillStyle = '#e4e7ea'; c.fillRect(HX(.03), FY(1.06), 44, 12);
  const tex = (k, s) => { let q = k; if (klein) { q = document.createElement('canvas'); q.width = q.height = 1024; q.getContext('2d').drawImage(k, 0, 0, 1024, 1024); } const t = new T.CanvasTexture(q); if (s) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: tex(C, 1), bump: tex(B), rau: tex(G) };
}

function karosserie() {
  const N = [7, 26, 16], ringe = [], Y = [.30, .33, .38, .45, .52, .6, .68, .76, .84, .92, 1, 1.06, 1.1, 1.13, 1.16, 1.2, 1.27, 1.35, 1.43, 1.51, 1.59, 1.66, 1.72, 1.77];
  Y.forEach(y => ringe.push([y, y, 0]));
  /* Dachkante rund, danach flach gewölbt zur Mitte */
  for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; ringe.push([1.77, 1.77 + .13 * Math.sin(a), .15 * (1 - Math.cos(a))]); }
  for (let i = 1; i <= 6; i++) { const t = i / 6; ringe.push([1.77, 1.90 + .05 * (1 - (1 - t) ** 2), .15 + t * .57]); }
  const halb = N[0] + N[1] + N[2], M = halb * 2, pos = [], idx = [];
  for (const [yy, y, d] of ringe) { const U = umriss(yy, d, N); for (let j = 0; j < M; j++) { const k = j <= halb ? j : M - j, s = j <= halb ? 1 : -1; pos.push(U[k][0], y, U[k][1] * s); } }
  for (let i = 0; i < ringe.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b2 = i * M + (j + 1) % M, c = a + M, d = b2 + M; idx.push(a, b2, d, a, d, c); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g = g.toNonIndexed();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    let nx = 0, nz = 0, ny = 0, y = 0; for (let k = 0; k < 3; k++) { nx += n.getX(i + k); nz += n.getZ(i + k); ny += n.getY(i + k); y += p.getY(i + k) / 3; }
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), yy = p.getY(i + k), z = p.getZ(i + k); let U, V;
      if (y > 1.77 || ny > 2.4) { U = 30 + (x + 2.3) * 4; V = 20 + z * 8; }
      else if (Math.abs(nz) >= Math.abs(nx)) { const r = nz > 0; U = r ? (x + 2.3) * SX : TW - (x + 2.3) * SX; V = (r ? 0 : 1) * RH + RH - (yy - .22) * SY; }
      else if (nx > 0) { U = 512 + z * -SX; V = 3 * RH - (yy - .22) * SY; } else { U = 1536 + z * SX; V = 3 * RH - (yy - .22) * SY; }
      uv[(i + k) * 2] = U / TW; uv[(i + k) * 2 + 1] = 1 - V / TH;
    }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
}

/* Stoßstange: runder Streifen am Umriss entlang */
function stange(y, x0, h, dick, hinten) {
  const U = umriss(y, 0, [10, 40, 26]); let P = [...U.map(q => [q[0], q[1]]), ...U.slice(1, -1).reverse().map(q => [q[0], -q[1]])];
  if (hinten) P = [...U.slice().reverse().map(q => [q[0], -q[1]]), ...U.slice(1)].map(q => q); 
  P = hinten ? [...U.slice().reverse(), ...U.slice(1).map(q => [q[0], -q[1]])].filter(q => q[0] < x0) : [...U, ...U.slice(0, -1).reverse().map(q => [q[0], -q[1]])].filter(q => q[0] > x0);
  const Q = 10, pos = [], idx = [], nn = P.length;
  P.forEach((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(nn - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, e = Math.min(1, i / 3, (nn - 1 - i) / 3), v = Math.sqrt(.15 + .85 * e);
    for (let k = 0; k < Q; k++) { const w = k / Q * Math.PI * 2, o = .035 + Math.cos(w) * dick * v; pos.push(q[0] + nx * o, y + Math.sin(w) * h * v, q[1] + nz * o); } });
  for (let i = 0; i < nn - 1; i++) for (let k = 0; k < Q; k++) { const a = i * Q + k, b = i * Q + (k + 1) % Q; idx.push(a, a + Q, b, b, a + Q, b + Q); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export async function ford({ klein = false } = {}) {
  try { const f = new FontFace('FordFraktur', `url(${new URL('../assets/fonts/unifraktur.woff2', import.meta.url)})`); await f.load(); document.fonts.add(f); } catch (e) { /* Ersatzschrift reicht */ }
  const auto = new T.Group(), bau = new T.Group(); auto.add(bau);
  const add = (g, m, x = 0, y = 0, z = 0, ziel = bau) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; ziel.add(o); return o; };
  const b = bilder(klein), std = (color, roughness = .5, metalness = 0, x = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...x });
  const lack = new T.MeshPhysicalMaterial({ map: b.map, bumpMap: b.bump, bumpScale: 1.4, roughnessMap: b.rau, roughness: 1, clearcoat: .9, clearcoatRoughness: .12, alphaTest: .5, side: T.DoubleSide, envMapIntensity: 1.05 });
  add(karosserie(), lack).receiveShadow = true;
  const weiss = std('#efece4', .32), chrom = std('#e8ebee', .16, 1), schwarz = std('#111113', .75), gummi = std('#1b1a1a', .88), holz = std('#a87a44', .7), rot = new T.MeshPhysicalMaterial({ color: '#b90f0c', roughness: .3, clearcoat: .8, clearcoatRoughness: .15 });
  add(new T.BoxGeometry(3.7, .5, 1.30), schwarz, 0, .52, 0); add(new T.BoxGeometry(1.2, .2, 1.2), schwarz, 0, .27, 0);
  add(stange(.43, 1.42, .082, .045), weiss); add(stange(.43, -1.75, .06, .035, true), weiss);
  /* Radlaufkanten */
  [[ACHSE_V, .418, .43], [ACHSE_H, .418, .372]].forEach(([x, rx, ry]) => [1, -1].forEach(s => { const g = new T.TorusGeometry(1, .035, 8, 40, Math.PI * .96); g.scale(rx, ry, .45); const o = add(g, rot, x, .355, s * .868); if (s < 0) o.rotation.y = Math.PI; }));
  /* Kühlergrill */
  { const c = document.createElement('canvas'); c.width = 512; c.height = 288; const q = c.getContext('2d'); q.fillStyle = '#17181a'; q.fillRect(0, 0, 512, 288); q.strokeStyle = '#dfe3e6'; q.lineWidth = 6; for (let i = 0; i <= 22; i++) { q.beginPath(); q.moveTo(i * 23.3, 0); q.lineTo(i * 23.3, 288); q.stroke(); } for (let i = 0; i <= 12; i++) { q.beginPath(); q.moveTo(0, i * 24); q.lineTo(512, i * 24); q.stroke(); }
    const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8; const nu = 24, nv = 12, W = v => mix(.36, .43, v), H = [.52, .905];
    const flaeche = (aus, breit, mat) => { const pos = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv; let u = i / nu * 2 - 1; const ecke = Math.max(0, 1 - Math.min(v, 1 - v) * 7), w = W(v) + breit - ecke * ecke * .05, z = u * w, y = mix(H[0] - breit, H[1] + breit, v); pos.push(frontX(y, z) + aus, y, -z); uv.push(i / nu, v); if (i < nu && j < nv) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, mat); };
    const doppelt = { side: T.DoubleSide }; flaeche(.012, .028, std('#e8ebee', .18, 1, doppelt)); flaeche(.022, 0, std('#ffffff', .35, .35, { map: m, ...doppelt })); }
  /* Scheinwerfer, Blinker */
  const licht = std('#fff6df', .12, 0, { emissive: '#ffe9b0', emissiveIntensity: .35 }), blink = {};
  [1, -1].forEach(s => { const z = s * .605, x = frontX(.80, z), dreh = new T.Group(); dreh.position.set(x + .005, .80, z); dreh.rotation.y = -s * .30; bau.add(dreh);
    const k = new T.CylinderGeometry(.118, .128, .07, 32); k.rotateZ(-Math.PI / 2); add(k, chrom, .012, 0, 0, dreh); const l = new T.SphereGeometry(.105, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); l.scale(1, .42, 1); l.rotateZ(-Math.PI / 2); add(l, licht, .045, 0, 0, dreh);
    const bl = blink[s] = std('#f0a13c', .3, 0, { emissive: '#ff9a1f', emissiveIntensity: 0 }), g = new T.SphereGeometry(.05, 16, 10); g.scale(1.5, .55, .7); add(g, bl, 1.82, 1.13, s * .70); const h = new T.SphereGeometry(.045, 14, 10); h.scale(.6, 1, .9); add(h, bl, -2.12, 1.02, s * .72);
    /* Spiegel */
    const arm = new T.CylinderGeometry(.009, .009, .26, 6); const ar = add(arm, chrom, 1.50, 1.24, s * .92); ar.rotation.set(s * 1.0, 0, -.35); const sp = new T.CylinderGeometry(.085, .085, .022, 24); sp.rotateZ(Math.PI / 2); add(sp, chrom, 1.47, 1.32, s * 1.02); });
  /* Scheibenwischer */
  [.02, -.52].forEach(z => { const g = new T.CylinderGeometry(.008, .006, .46, 6), x = frontX(1.3, z + .2); const o = add(g, chrom, x + .012, 1.27, z + .2); o.rotation.set(1.28, 0, .15); });
  /* Kennzeichen */
  { const c = document.createElement('canvas'); c.width = 384; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#f4f3ee'; q.fillRect(0, 0, 384, 96); q.strokeStyle = '#111'; q.lineWidth = 7; q.strokeRect(5, 5, 374, 86); q.fillStyle = '#111'; q.font = '700 72px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('GK  399', 192, 52, 330); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace;
    const o = add(new T.PlaneGeometry(.46, .115), std('#fff', .5, 0, { map: m }), XF(.40) + .098, .425, 0); o.rotation.y = Math.PI / 2; const h = add(new T.PlaneGeometry(.46, .115), std('#fff', .5, 0, { map: m }), -2.19, .60, 0); h.rotation.y = -Math.PI / 2; }
  /* Blaulicht */
  const blau = std('#1b37c8', .12, 0, { emissive: '#2a55ff', emissiveIntensity: .25, transparent: true, opacity: .95 });
  add(new T.CylinderGeometry(.085, .10, .07, 24), rot, 1.08, 1.965, 0); { const g = new T.SphereGeometry(.075, 24, 12, 0, 7, 0, Math.PI / 2); g.scale(1, 1.1, 1); add(g, blau, 1.08, 2.09, 0); add(new T.CylinderGeometry(.075, .078, .10, 24), blau, 1.08, 2.045, 0); }
  /* Gerätekasten und Leitern auf dem Dach */
  add(new T.BoxGeometry(1.28, .15, .60), rot, -1.18, 2.0, .10); [[.16, 2.03, 2.5, -.55], [-.12, 2.09, 2.2, -.45]].forEach(([z, y, l, x]) => { [-.15, .15].forEach(d => add(new T.BoxGeometry(l, .05, .035), holz, x + .35, y, z + d)); for (let i = 0; i < 9; i++) add(new T.BoxGeometry(.03, .025, .30), holz, x + .35 - l / 2 + .12 + i * (l - .24) / 8, y, z); });
  [-1.6, -.55, .55].forEach(x => add(new T.BoxGeometry(.04, .035, 1.15), chrom, x, 1.945, 0));
  /* Räder */
  const raeder = [], reifen = new T.LatheGeometry([[.17, -.075], [.255, -.09], [.305, -.085], [RAD, -.05], [RAD, .05], [.305, .085], [.255, .09], [.17, .075]].map(q => new T.Vector2(...q)), 40), felge = new T.LatheGeometry([[0, .03], [.10, .035], [.15, .02], [.195, .055], [.215, .075]].map(q => new T.Vector2(...q)), 32), kappe = new T.SphereGeometry(.10, 24, 10, 0, 7, 0, Math.PI / 2); kappe.scale(1, .42, 1); kappe.translate(0, .038, 0);
  for (const x of [ACHSE_V, ACHSE_H]) for (const s of [1, -1]) { const lenk = new T.Group(), rad = new T.Group(); lenk.position.set(x, RAD, s * .745); auto.add(lenk); lenk.add(rad); const nabe = new T.Group(); nabe.rotation.x = s * Math.PI / 2; rad.add(nabe); add(reifen, gummi, 0, 0, 0, nabe); const f = add(felge, std('#17171a', .35, .3, { side: T.DoubleSide }), 0, 0, 0, nabe); f.castShadow = false; add(kappe, weiss, 0, 0, 0, nabe); add(new T.BoxGeometry(.05, .012, .05), chrom, .0, .08, 0, nabe); raeder.push({ rad, lenk, vorn: x > 0 }); }
  let weg = 0;
  return { auto, bau, radstand: ACHSE_V - ACHSE_H, achseHinten: ACHSE_H,
    /* Weg in Metern dreht die Räder, Lenkwinkel stellt die Vorderräder */
    stell({ s = weg, lenkung = 0, neigung = 0, nicken = 0, blinker = 0, blaulicht = false, t = 0 }) {
      weg = s; raeder.forEach(r => { r.rad.rotation.z = -s / RAD; if (r.vorn) r.lenk.rotation.y = lenkung; });
      bau.rotation.set(neigung, 0, nicken); const an = Math.floor(t / 380) % 2 === 0; [1, -1].forEach(q => { blink[q].emissiveIntensity = blinker === q && an ? 3.2 : 0; });
      blau.emissiveIntensity = blaulicht ? (Math.sin(t / 70) > .2 ? 5 : .4) : .25; } };
}
/* Spiegelwelt: Himmel hell, Horizont warm, Boden dunkel */
export function spiegelwelt(renderer) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const q = c.getContext('2d'), v = q.createLinearGradient(0, 0, 0, 256);
  [[0, '#ffffff'], [.25, '#dfeaf2'], [.44, '#fbf1df'], [.5, '#e9c9a0'], [.54, '#8a6f55'], [1, '#4a3a2e']].forEach(s => v.addColorStop(...s)); q.fillStyle = v; q.fillRect(0, 0, 512, 256);
  q.fillStyle = '#fff'; q.filter = 'blur(6px)'; q.fillRect(60, 24, 120, 34); q.fillRect(300, 40, 90, 26); q.fillStyle = 'rgba(80,60,46,.8)'; for (let i = 0; i < 14; i++) q.fillRect(i * 38, 112 - (i * 7 % 13), 24, 20);
  const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; const p = new T.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; p.dispose(); return e;
}
