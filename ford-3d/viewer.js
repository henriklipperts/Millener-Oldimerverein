// Drehansicht des Ford Taunus Transit. Reines WebGL2, ohne fremde Bibliothek.
// ford.bin: Netz mit eingerechnetem Licht, env.webp: Himmel für die Spiegelungen, tex/: Kennzeichen, Reifen, Holz, Instrumente
import { VS, FS, FS_GLAS, FS_HAUBE, VS_BG, FS_BG, VS_SCHEIN, FS_SCHEIN, FS_KOPIE } from './shader.js';

// Für die Website angepasst: läuft im Abschnitt #ford-3d, lädt erst nach einem Klick (js/ford-3d.js)
const el = id => document.getElementById('f3-' + id), haus = document.getElementById('ford-3d'), canvas = el('bild');
let sichtbar = true; new IntersectionObserver(e => { sichtbar = e[e.length - 1].isIntersecting; }).observe(canvas);   // ausserhalb des Bildschirms wird nicht gerechnet
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const klemm = (v, a, b) => Math.min(b, Math.max(a, v)), weich = t => t * t * (3 - 2 * t);

// ---------------------------------------------------------------- Matrizen (spaltenweise)
const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]; return r; };
const eins = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
function umkehr(m) {
  const s = [], r = new Float32Array(16); for (let i = 0; i < 4; i++) s.push([m[i], m[4 + i], m[8 + i], m[12 + i], ...[0, 1, 2, 3].map(j => +(i === j))]);
  for (let i = 0; i < 4; i++) { let p = i; for (let k = i; k < 4; k++) if (Math.abs(s[k][i]) > Math.abs(s[p][i])) p = k; [s[i], s[p]] = [s[p], s[i]]; const d = s[i][i]; s[i] = s[i].map(v => v / d); for (let k = 0; k < 4; k++) if (k !== i) { const f = s[k][i]; s[k] = s[k].map((v, j) => v - f * s[i][j]); } }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j * 4 + i] = s[i][4 + j]; return r;
}
function kamera(auge, ziel, fov, seite, nah, weit, versatz) {
  const z = norm([0, 1, 2].map(k => auge[k] - ziel[k])), x = norm(kreuz([0, 0, 1], z)), y = kreuz(z, x), f = 1 / Math.tan(fov / 2);
  const v = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * auge[0] + x[1] * auge[1] + x[2] * auge[2]), -(y[0] * auge[0] + y[1] * auge[1] + y[2] * auge[2]), -(z[0] * auge[0] + z[1] * auge[1] + z[2] * auge[2]), 1]);
  const p = new Float32Array([f / seite, 0, 0, 0, 0, f, 0, 0, versatz[0], versatz[1], -(weit + nah) / (weit - nah), -1, 0, 0, -2 * weit * nah / (weit - nah), 0]); return { vp: mul(p, v), x, y, z };
}
// Drehung um eine Achse durch den Punkt o
function drehung(o, u, w) {
  const c = Math.cos(w), s = Math.sin(w), k = 1 - c, [x, y, z] = u, m = [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k];
  return new Float32Array([m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, o[0] - (m[0] * o[0] + m[3] * o[1] + m[6] * o[2]), o[1] - (m[1] * o[0] + m[4] * o[1] + m[7] * o[2]), o[2] - (m[2] * o[0] + m[5] * o[1] + m[8] * o[2]), 1]);
}

// ---------------------------------------------------------------- Laden mit echtem Fortschritt
const HANDY = window.__test !== 1 && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;   // Telefone bekommen ein leichteres Netz
const NETZ = 'ford-web.bin', GROSS = { [NETZ]: 7001168, 'env.webp': 192468, 'hintergrund.webp': 63778 }; let geladen = 0; const gesamt = Object.values(GROSS).reduce((a, b) => a + b);
async function hole(name) {
  const r = await fetch(new URL(name, import.meta.url)); if (!r.ok) throw new Error(name + ' ' + r.status); if (!r.body) return new Uint8Array(await r.arrayBuffer());
  const teile = [], l = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; teile.push(value); n += value.length; geladen += value.length; el('balken').style.transform = `scaleX(${Math.min(1, geladen / gesamt)})`; }
  return klebe(teile, n);
}
function klebe(teile, n) { const a = new Uint8Array(n); let o = 0; for (const t of teile) { a.set(t, o); o += t.length; } return a; }
// Das Netz ist gepackt und liegt als Liste von Base64-Stücken in einer JSON-Datei
async function holeNetz(name) { const roh = await hole(name); if (name.endsWith('.bin')) return auspacken(roh); const l = JSON.parse(new TextDecoder().decode(roh)), teile = l.map(s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < a.length; i++) a[i] = t.charCodeAt(i); return a; }); return auspacken(klebe(teile, teile.reduce((n, t) => n + t.length, 0))); }
async function auspacken(a) { const s = new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()); }
async function bildDatei(name) { const b = await fetch(new URL('tex/' + name + '.webp', import.meta.url)).then(r => r.blob()); return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }

function lese(b) {                                       // Gegenstück zu pack.mjs
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), K = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), d = b.subarray(4 + n);
  for (const m of K.meshes) {
    let o = m.o; const k = m.t * 3, idx = m.n > 65535 ? new Uint32Array(k) : new Uint16Array(k); let oben = 0; for (let i = 0; i < k; i++) { const v = d[o + i] | d[o + k + i] << 8 | d[o + 2 * k + i] << 16; idx[i] = oben - v; if (!v) oben++; } o += 3 * k;
    const d16 = (z, s, a) => { let p = 0; for (let i = 0; i < m.n; i++) { const v = d[o + i] | d[o + m.n + i] << 8; p = (p + (v & 1 ? -(v + 1) / 2 : v / 2)) & 65535; z[i * s + a] = p; } o += 2 * m.n; };
    const d8 = (z, s, a) => { let p = 0; for (let i = 0; i < m.n; i++) { p = (p + d[o + i]) & 255; z[i * s + a] = p; } o += m.n; };
    m.idx = idx; m.pos = new Uint16Array(m.n * 4); for (let i = 0; i < 3; i++) d16(m.pos, 4, i); d8(m.pos, 4, 3); m.nrm = new Int16Array(m.n * 2); for (let i = 0; i < 2; i++) d16(m.nrm, 2, i);
    if (m.u) { m.uv = new Uint16Array(m.n * 2); for (let i = 0; i < 2; i++) d16(m.uv, 2, i); }
    m.licht = []; for (let q = 0; q < m.s; q++) { const z = new Uint8Array(m.n * 8); for (let i = 0; i < 8; i++) d8(z, 8, i); if (q) for (let i = 0; i < z.length; i++) z[i] += m.licht[0][i]; m.licht.push(z); }
  }
  const f = K.floor; let o = f.o; f.bild = new Uint8Array(f.w * f.h * 4); for (let q = 0; q < 3; q++) { const z = f.bild; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const i = (y * f.w + x) * 4 + q, l = x ? z[i - 4] : 0, u = y ? z[i - f.w * 4] : 0, e = x && y ? z[i - f.w * 4 - 4] : 0, p = x && y ? klemm(l + u - e, 0, 255) : l || u; z[i] = p + d[o++]; } }
  f.farbe = new Uint8Array(f.cw * f.ch * 4); for (let q = 0; q < 4; q++) { let p = 0; for (let i = 0; i < f.cw * f.ch; i++) { p = (p + d[o++]) & 255; f.farbe[i * 4 + q] = p; } } return K;
}

// ---------------------------------------------------------------- WebGL
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__test });
function programm(vs, fs, def = '') {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s.replace('#version 300 es', '#version 300 es\n' + def)); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u };
}
const aniso = gl && gl.getExtension('EXT_texture_filter_anisotropic');
function textur(quelle, { w, h, wdh = true, rgba } = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, quelle); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, quelle);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const r = wdh ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, r); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, r);
  if (aniso && !rgba) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return t;
}
async function himmelWuerfel(bytes) {
  const b = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), t = gl.createTexture(); const teile = []; let y = 0; for (let n = 1024, l = 0; n >= 8; n /= 2, l++) { for (let f = 0; f < 6; f++) teile.push(createImageBitmap(b, f * n, y, n, n, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).then(q => [q, l, f])); y += n; }
  const fertig = await Promise.all(teile); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 8, gl.RGBA8, 1024, 1024); for (const [q, l, f] of fertig) gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, l, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, q);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAX_LEVEL, 7); return t;
}
// Kachel mit Rauschen: r,g = Blechwellen, b = feines Korn, a = grobe Flecken im Boden
function rauschen() {
  const N = 256, z = new Uint8Array(N * N * 4); let s = 7; const zuf = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const feld = stufen => { const f = new Float32Array(N * N); for (const [g, a] of stufen) { const q = new Float32Array(g * g).map(zuf); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * g, v = y / N * g, i = u | 0, j = v | 0, m = weich(u - i), n = weich(v - j), w = (a_, b_) => q[(b_ % g) * g + a_ % g]; f[y * N + x] += a * ((w(i, j) * (1 - m) + w(i + 1, j) * m) * (1 - n) + (w(i, j + 1) * (1 - m) + w(i + 1, j + 1) * m) * n - .5); } } let e = 0; for (const v of f) e = Math.max(e, Math.abs(v)); return f.map(v => .5 + .5 * v / e); };
  [[[16, 1], [32, .35]], [[16, 1], [32, .35]], [[128, 1], [256, 1.2], [64, .5]], [[4, 1], [8, .8], [16, .5], [32, .35], [64, .25]]].forEach((st, k) => { const f = feld(st); for (let i = 0; i < N * N; i++) z[i * 4 + k] = f[i] * 255; }); return textur(z, { w: N, h: N });
}

const TEX = {                                            // Farbe, Relief, Stärke des Reliefs, Wiederholung
  tyre: ['tyre', 'tyre_n', 1], wood: ['wood', 'wood_n', .8, 1, 4], plate: ['plate_front'], plate_rear: ['plate_rear'], crest: ['crest'], gauge: ['gauge'], gauge1: ['gauge1'], gauge2: ['gauge2'], seatA: [0, 'leather_n', .7, 10, 10], seatB: [0, 'leather_n', .7, 10, 10], reflector: [0, 'lens_n', .55],
};
let K, prog, netze, tex = {}, env, band, boden, bodenFarbe, laerm, leer;
function baue() {
  const MATS = K.mats.length, def = `#define MATS ${MATS}\n`; prog = { 'solid': programm(VS, FS, def), 'solid3': programm(VS, FS, def + '#define DYN\n'), tex: programm(VS, FS, def + '#define TEX\n'), tex3: programm(VS, FS, def + '#define TEX\n#define DYN\n'), glas: programm(VS, FS_GLAS, def), haube: programm(VS, FS_HAUBE, def), bg: programm(VS_BG, FS_BG), kopie: programm(VS_BG, FS_KOPIE), schein: programm(VS_SCHEIN, FS_SCHEIN) };
  const ART = { paint: 1, chrome: 2, reflector: 3, slot: 4, mirror: 2, mirrorback: 2, redlens: 5, letshadow: 6 }; K.tafel = new Float32Array(MATS * 8); K.mats.forEach((m, i) => K.tafel.set([...m.color.map((v, k) => m.name in TEX && TEX[m.name][0] ? 1 : v), Math.max(m.rough, .03), m.metal, m.coat, m.spec, m.name === 'glass' ? .10 : m.name === 'lens' ? .02 : ART[m.name] || 0], i * 8));
  netze = K.meshes.map(m => {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); const puffer = (d, a, n, t, nm, s, o) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); for (const [q, w] of a) { gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, n, t, nm, s, w); } };
    puffer(m.pos, [[0, 0]], 4, gl.UNSIGNED_SHORT, true, 8); puffer(m.nrm, [[1, 0]], 2, gl.SHORT, false, 4); if (m.uv) puffer(m.uv, [[2, 0]], 2, gl.UNSIGNED_SHORT, true, 4); m.licht.forEach((l, q) => puffer(l, [[3 + 2 * q, 0], [4 + 2 * q, 4]], 4, gl.UNSIGNED_BYTE, true, 8));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); const r = { v, n: m.t * 3, e: (m.e || 0) * 3, typ: m.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, g: m.g, c: m.c, dyn: m.s > 1, t: m.c.startsWith('tex_') ? m.c.slice(4) : null, uv: m.u ? [m.u[0], m.u[1], m.u[2] - m.u[0], m.u[3] - m.u[1]] : [0, 0, 1, 1] }; for (const k of ['pos', 'nrm', 'uv', 'licht', 'idx']) delete m[k]; return r;
  });
}

// ---------------------------------------------------------------- Zustand
const S = { gier: .62, nick: .13, abst: 8.4, ziel: [-1.02, 0, .93], tuer: 0, pumpe: 0, licht: 0, blau: 0, abend: 0, dreh: !ruhig, zeit: 0 }, Z = { gier: .62, nick: .13, abst: 8.4, ziel: [-1.02, 0, .93], tuer: 0, pumpe: 0, licht: 0, blau: 0, abend: 0 };
const KLEIN = matchMedia('(pointer: coarse)').matches || window.__test === 1, FOV = 27 * Math.PI / 180; let breit = 1, hoch = 1, noetig = true, faktor = 1, bereit = false;
const passend = () => klemm(1.1 * hoch / breit, 1, 2.4);                       // im Hochformat weiter weg, damit der ganze Wagen hineinpasst
const max = () => 12 * passend();
// In Bewegung höchstens doppelte Auflösung, im Stand die volle des Bildschirms (Handys haben drei Bildpunkte je Punkt)
function groesse(faktor = 1, ruht = false) { let d = klemm(devicePixelRatio || 1, KLEIN ? 1 : 1.75, ruht ? 3 : 2) * faktor; const viel = canvas.clientWidth * canvas.clientHeight * d * d; if (ruht && viel > 9e6) d *= Math.sqrt(9e6 / viel); const w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; feinBilder = 0; } breit = canvas.clientWidth || 1; hoch = canvas.clientHeight || 1; const k = document.querySelector('[data-kopf]'); kopf = k ? k.getBoundingClientRect().bottom * 2.6 / hoch : 0; }
let kopf = 0;                                             // Höhe des Verlaufs hinter der Überschrift, nur wenn die Seite eine mit data-kopf hat
new ResizeObserver(() => { noetig = true; }).observe(canvas);

function setze(P, f) { gl.useProgram(P.p); const u = P.u; gl.uniform3fv(u.uCam, f.auge); if (u.uW) gl.uniform3fv(u.uW, f.w); gl.uniform1f(u.uExp, f.bel); gl.uniform1f(u.uAbend, S.abend); gl.uniform1i(u.uEnv, 0); gl.uniform1i(u.uFloor, 1); gl.uniform1i(u.uFloorC, 2); gl.uniform1i(u.uNoise, 3); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform2f(u.uKopf, kopf ? 3.4 : 0, kopf); const q = K.floor; gl.uniform4f(u.uFl, q.x0, q.y0, q.lx, q.ly); gl.uniform3fv(u.uBoden, f.boden); gl.uniform4f(u.uBlau, S.zeit * 9, 0, 0, S.blau * 1.5); gl.uniform1f(u.uLicht, S.licht);
  if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, f.vp); if (u.uMat) { gl.uniform4fv(u.uMat, K.tafel); gl.uniform3fv(u.uLo, K.lo); gl.uniform3f(u.uSz, K.hi[0] - K.lo[0], K.hi[1] - K.lo[1], K.hi[2] - K.lo[2]); gl.uniform1f(u.uEmax, K.Emax); } }
// ---------------------------------------------------------------- Standbild: 16 leicht versetzte Bilder werden gemittelt, damit jede Kante glatt ist
let fein = null, feinBilder = 0, wackel = [0, 0]; const FEIN = 16, halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - .5; };
function feinPuffer() {
  if (fein && fein.w === canvas.width && fein.h === canvas.height) return fein; if (fein === false) return fein; if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return fein = false;
  if (fein) { gl.deleteTexture(fein.bild); gl.deleteTexture(fein.summe); gl.deleteFramebuffer(fein.f); } const w = canvas.width, h = canvas.height, neu = art => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, art, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
  const z = { w, h, bild: neu(gl.RGB8), summe: neu(gl.RGBA16F), f: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, z.summe, 0); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return fein = ok ? z : false;
}
function verfeinere() {
  const z = feinPuffer(); if (!z) { feinBilder = FEIN; return; } feinBilder++; wackel = [halton(feinBilder, 2), halton(feinBilder, 3)]; zeichne(); wackel = [0, 0];
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, z.bild); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, z.w, z.h); gl.useProgram(prog.kopie.p); gl.uniform1i(prog.kopie.u.uBild, 0); gl.bindVertexArray(leer); gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); if (feinBilder === 1) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1f(prog.kopie.u.uTeil, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, z.summe); gl.uniform1f(prog.kopie.u.uTeil, 1 / feinBilder); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
}
function zeichne() {
  gl.viewport(0, 0, canvas.width, canvas.height); const c = Math.cos(S.nick), auge = [S.ziel[0] + S.abst * c * Math.cos(S.gier), S.ziel[1] + S.abst * c * Math.sin(S.gier), Math.max(S.ziel[2] + S.abst * Math.sin(S.nick), .06)];
  const kam = kamera(auge, S.ziel, FOV, breit / hoch, klemm(S.abst * .04, .02, .4), 90, [wackel[0] * 2 / canvas.width, wackel[1] * 2 / canvas.height]); const wt = weich(klemm(S.tuer, 0, 1)), wp = weich(klemm(S.pumpe, 0, 1)), f = { auge, vp: kam.vp, w: [1 - wt, wt * (1 - wp), wt * wp], bel: S.bel || .86, boden: [.215, .211, .202].map((a, k) => a * K.open[k] / Math.PI) };
  const h = K.hinge, u = norm([0, 1, 2].map(k => h[0][k] - h[1][k])), M = { body: eins(), rear: drehung(h[0], u, -128 * Math.PI / 180 * wt), pump: eins() }; M.pump[12] = -K.slide * wp;
  [[env, gl.TEXTURE_CUBE_MAP], [boden, gl.TEXTURE_2D], [bodenFarbe, gl.TEXTURE_2D], [laerm, gl.TEXTURE_2D]].forEach(([t, z], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(z, t); });
  gl.bindVertexArray(leer); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); setze(prog.bg, f); gl.uniformMatrix4fv(prog.bg.u.uInv, false, umkehr(f.vp)); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, band); gl.uniform1i(prog.bg.u.uBand, 4); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); let P = null;
  const male = (m, art) => { const q = prog[art]; if (q !== P) { setze(q, f); P = q; } gl.uniformMatrix4fv(q.u.uM, false, M[m.g]); gl.uniform4fv(q.u.uUV, m.uv);
    if (m.t) { const [b, r, s = 0, x = 1, y = 1] = TEX[m.t]; gl.uniform1i(q.u.uBase, 4); gl.uniform1i(q.u.uNrm, 5); gl.uniform4f(q.u.uTex, b && tex[b] ? 1 : 0, r && tex[r] ? s : 0, 0, 0); gl.uniform2f(q.u.uRep, x, y); if (b && tex[b]) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tex[b]); } if (r && tex[r]) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex[r]); } }
    gl.bindVertexArray(m.v);
    if (m.e) { gl.enable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, m.e, m.typ, 0); gl.disable(gl.CULL_FACE); }                                // geschlossene Teile: nur die Vorderseite
    if (m.n > m.e) gl.drawElements(gl.TRIANGLES, m.n - m.e, m.typ, m.e * (m.typ === gl.UNSIGNED_INT ? 4 : 2)); };
  for (const m of netze) if (!['glass', 'dome', 'decal'].includes(m.c) && (m.g !== 'pump' || S.tuer > .001)) male(m, (m.t ? 'tex' : 'solid') + (m.dyn ? '3' : ''));
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); for (const m of netze) if (m.c === 'decal') male(m, 'solid'); gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.enable(gl.BLEND); gl.depthMask(false);
  for (const m of netze) if (m.c === 'dome') { gl.blendFunc(gl.ZERO, gl.SRC_COLOR); setze(prog.haube, f); P = null; gl.uniform1f(prog.haube.u.uLauf, 0); male(m, 'haube'); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1f(prog.haube.u.uLauf, 1); male(m, 'haube'); }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const m of netze) if (m.c === 'glass') male(m, 'glas');
  const schein = (p, r, col, a) => { if (a < .004) return; gl.useProgram(prog.schein.p); P = null; gl.bindVertexArray(leer); gl.uniformMatrix4fv(prog.schein.u.uVP, false, f.vp); gl.uniform4f(prog.schein.u.uS, ...p, r); const g = 1 / Math.tan(FOV / 2); gl.uniform2f(prog.schein.u.uAsp, g * hoch / breit, g); gl.uniform4f(prog.schein.u.uF, ...col, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  gl.blendFunc(gl.ONE, gl.ONE); for (const s of [1, -1]) { const p = [1.05, .488 * s, .74], d = norm(auge.map((v, k) => v - p[k])); schein(p, .42, [1, .90, .72], S.licht * (.30 + .45 * S.abend) * Math.pow(Math.max(d[0], 0), 3)); }
  if (S.blau > 0) { const p = [.335, 0, 2.012], w = Math.atan2(auge[1] - p[1], auge[0] - p[0]), k = Math.pow(Math.abs(Math.cos(w - S.zeit * 9)), 22); schein(p, .55, [.10, .28, 1], S.blau * (.10 + .9 * k)); }
  gl.depthMask(true); gl.disable(gl.BLEND);
}

// ---------------------------------------------------------------- Bildtakt: nur zeichnen, wenn sich etwas ändert
let vorher = 0, langsam = 0, stillSeit = 0; const naehe = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
function takt(t) {
  requestAnimationFrame(takt); if (!bereit || !sichtbar) { vorher = t; return; } const dt = Math.min(.1, (t - vorher) / 1000 || .016); vorher = t; let bewegt = false;
  if (S.dreh && !finger.size) { Z.gier += dt * .16; bewegt = true; }
  for (const k of ['gier', 'nick', 'abst']) if (Math.abs(S[k] - Z[k]) > 1e-4) { S[k] = naehe(S[k], Z[k], S.fahrt ? 3.4 : 11, dt); bewegt = true; }
  S.ziel.forEach((v, k) => { if (Math.abs(v - Z.ziel[k]) > 2e-4) { S.ziel[k] = naehe(v, Z.ziel[k], S.fahrt ? 3.4 : 11, dt); bewegt = true; } });
  if (bewegt) S.abst = draussen(S);
  const schritt = (k, d) => { if (S[k] !== Z[k]) { S[k] = S[k] < Z[k] ? Math.min(Z[k], S[k] + dt / d) : Math.max(Z[k], S[k] - dt / d); bewegt = true; } };
  if (!(Z.tuer === 0 && S.pumpe > 0)) schritt('tuer', ruhig ? .01 : 1.7); if (!(Z.pumpe === 1 && S.tuer < .55)) schritt('pumpe', ruhig ? .01 : 1.6); schritt('licht', .35); schritt('blau', .25); schritt('abend', .9); if (S.blau > 0 && !ruhig) { S.zeit += dt; bewegt = true; }
  if (bewegt) { stillSeit = t; feinBilder = 0; langsam = dt > .034 ? langsam + 1 : Math.max(0, langsam - .5); if (langsam > 14 && faktor > .5) { faktor = Math.max(.5, faktor * .8); langsam = 0; } }
  const ruht = !bewegt && t - stillSeit > 160; groesse(ruht ? 1 : faktor, ruht && !window.__test); if (bewegt || noetig) { noetig = false; feinBilder = 0; zeichne(); } else if (ruht && feinBilder < FEIN && !window.__test) verfeinere();
}

// ---------------------------------------------------------------- Bedienung
const finger = new Map(); let letzte = null;
// kleinster Abstand, bei dem die Kamera noch vor dem Blech steht und nicht im Wagen landet
const draussen = s => { const c = Math.cos(s.nick), d = [c * Math.cos(s.gier), c * Math.sin(s.gier), Math.sin(s.nick)]; let t = s.abst;
  for (let i = 0; i < 16; i++) { const p = s.ziel.map((v, k) => v + d[k] * t), e = Math.hypot(Math.max(-3.3 - .75 * S.pumpe - p[0], p[0] - 1.15, 0), Math.max(Math.abs(p[1]) - .92, 0), Math.max(p[2] - 2.05, 0)); if (e >= .4) break; t += .405 - e; } return t; };
const grenze = () => { Z.nick = klemm(Z.nick, -.04, 1.35); Z.abst = klemm(Z.abst, .6, max()); Z.ziel[0] = klemm(Z.ziel[0], -3.6, 1.2); Z.ziel[1] = klemm(Z.ziel[1], -1, 1); Z.ziel[2] = klemm(Z.ziel[2], .15, 2.2); Z.abst = draussen(Z); };
const anhalten = () => { S.dreh = false; S.fahrt = false; };
function schieben(dx, dy) { const s = 2 * Z.abst * Math.tan(FOV / 2) / hoch, r = [-Math.sin(S.gier), Math.cos(S.gier)]; Z.ziel[0] -= dx * s * r[0]; Z.ziel[1] -= dx * s * r[1]; Z.ziel[2] += dy * s; }
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); finger.set(e.pointerId, [e.clientX, e.clientY]); letzte = null; anhalten(); el('tipp').classList.add('weg'); });
canvas.addEventListener('pointermove', e => {
  const a = finger.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; finger.set(e.pointerId, [e.clientX, e.clientY]);
  if (finger.size === 1) { if (e.buttons & 2 || e.shiftKey) schieben(dx, dy); else { const k = klemm(Z.abst / 8, .35, 1); Z.gier -= dx * .0062 * k; Z.nick += dy * .0050 * k; } }
  else if (finger.size === 2) { const [p, q] = [...finger.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (letzte) { Z.abst *= letzte.d / d; schieben(m[0] - letzte.m[0], m[1] - letzte.m[1]); } letzte = { d, m }; }
  grenze(); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { finger.delete(e.pointerId); letzte = null; });
canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !haus.classList.contains('f3-gross')) return; e.preventDefault(); anhalten(); const v = Z.abst; Z.abst *= Math.exp(klemm(e.deltaY, -120, 120) * (e.ctrlKey ? .012 : .0016)); grenze(); const k = 1 - Z.abst / v, x = e.clientX - canvas.getBoundingClientRect().left - breit / 2, y = e.clientY - canvas.getBoundingClientRect().top - hoch / 2; if (k > 0) schieben(-x * k, -y * k); grenze(); }, { passive: false });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('keydown', e => { const k = { ArrowLeft: () => Z.gier -= .18, ArrowRight: () => Z.gier += .18, ArrowUp: () => Z.nick += .1, ArrowDown: () => Z.nick -= .1, '+': () => Z.abst *= .88, '-': () => Z.abst /= .88 }[e.key]; if (k) { e.preventDefault(); anhalten(); k(); grenze(); } });

const SICHT = {                                          // Blickwinkel: Drehung, Neigung, Abstand, Ziel, feste Entfernung im Hochformat
  schraeg: [.62, .13, 8.4, [-1.02, 0, .93]], vorne: [0.02, .06, 7.0, [-.2, 0, .98]], seite: [Math.PI / 2, .05, 8.6, [-1.02, 0, .95]], heck: [Math.PI + .52, .13, 8.0, [-1.3, 0, .95]],
  cockpit: [.34, .30, 2.45, [.10, .12, 1.30], 1], pumpe: [Math.PI + .40, .20, 4.0, [-3.05, 0, 1.02], 1],
};
function fahre(name) { const [g, n, a, z, fest] = SICHT[name]; S.dreh = false; S.fahrt = true; const u = 2 * Math.PI; Z.gier = g + Math.round((S.gier - g) / u) * u; Z.nick = n; Z.abst = a * (fest ? Math.sqrt(passend()) : passend()); Z.ziel = [...z]; el('tipp').classList.add('weg'); for (const b of haus.querySelectorAll('[data-sicht]')) b.setAttribute('aria-pressed', b.dataset.sicht === name); if (ruhig) { S.gier = Z.gier; S.nick = Z.nick; S.abst = Z.abst; S.ziel = [...Z.ziel]; } noetig = true; }
const heck = auf => { Z.tuer = Z.pumpe = +auf; el('heck').setAttribute('aria-pressed', auf); el('heck').textContent = auf ? 'Heck schließen' : 'Heck öffnen'; if (auf) fahre('pumpe'); };
for (const b of haus.querySelectorAll('[data-sicht]')) b.onclick = () => fahre(b.dataset.sicht);
el('heck').onclick = () => heck(!Z.tuer); for (const [id, k] of [['blaulicht', 'blau'], ['lampen', 'licht'], ['abend', 'abend']]) el(id).onclick = e => { Z[k] = +!Z[k]; e.currentTarget.setAttribute('aria-pressed', !!Z[k]); haus.classList.toggle('abend', !!Z.abend); noetig = true; };

// ---------------------------------------------------------------- Start
async function start() {
  if (!gl) throw new Error('WebGL2 fehlt'); const [a, b, c] = await Promise.all([holeNetz(NETZ), hole('env.webp'), hole('hintergrund.webp')]); K = lese(a); baue(); env = await himmelWuerfel(b); band = textur(await createImageBitmap(new Blob([c], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const q = K.floor; boden = textur(q.bild, { w: q.w, h: q.h, wdh: false }); bodenFarbe = textur(q.farbe, { w: q.cw, h: q.ch, wdh: false }); laerm = rauschen(); leer = gl.createVertexArray();
  const namen = [...new Set(Object.values(TEX).flatMap(t => [t[0], t[1]]).filter(Boolean))]; await Promise.all(namen.map(async n => { tex[n] = textur(await bildDatei(n)); }));
  groesse(); Z.abst = S.abst = 8.4 * passend(); bereit = true; zeichne(); haus.classList.add('da');
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); bereit = false; }); canvas.addEventListener('webglcontextrestored', () => { location.hash = 'ford-drehen'; location.reload(); });
start().then(() => requestAnimationFrame(takt)).catch(e => { console.error(e); haus.classList.add('fehler'); });
window.__ford = { S, Z, SICHT, fahre, heck, zeichne: () => { groesse(); if (window.__fein) { feinBilder = 0; for (let i = 0; i < FEIN; i++) verfeinere(); } else zeichne(); }, bereit: () => bereit, passend };
