/* Werkstatt: Scrollen restauriert den Ford Transit (Rost, Grundierung, Lack, Start, Ausfahrt).
   Die drei Zustände sind deckungsgleiche Bilder, der Übergang läuft über eine WebGL-Maske. */
{
const $ = s => document.querySelector(s);
const wk = $('.wk'), stage = $('.wk-stage'), truck = $('.wk-truck'), gl0 = $('.wk-gl'), fx = $('.wk-fx');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ramp = (p, a, b) => clamp((p - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);
const LAMPS = [[.111, .601], [.303, .617]], PIPE = [.9, .76];

/* ---------- Ford in WebGL ---------- */
const gl = gl0.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
const U = {};
let ready = false;
function program() {
  const vs = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;varying vec2 v;
uniform sampler2D rost,grund,lack,maske;uniform float a,b,licht,tor,zeit;uniform vec2 lampe;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*9.1)*.08;}
void main(){
  float al=texture2D(maske,v).r;
  float g=fbm(v*vec2(9.,8.));
  float t1=v.x*.74+(1.-v.y)*.1+(g-.5)*.2+.06;
  float t2=v.x*.8+(1.-v.y)*.08+(g-.5)*.12+.06;
  float e1=a*1.2-t1,e2=b*1.2-t2;
  vec3 c=mix(texture2D(rost,v).rgb,texture2D(grund,v).rgb,smoothstep(0.,.012,e1));
  float spray=smoothstep(-.02,.14,e2+(n(v*vec2(520.,430.))-.5)*.05);
  c=mix(c,texture2D(lack,v).rgb,spray);
  float d=distance(v*vec2(1.333,1.),lampe*vec2(1.333,1.));
  float l=mix(.05+.95*exp(-d*d*5.),1.,licht);
  c*=mix(vec3(1.,.8,.58),vec3(1.,.95,.87),licht)*l;
  float glut=smoothstep(-.003,0.,e1)*smoothstep(.009,0.,e1)*step(.001,a)*step(a,.999);
  c+=vec3(1.,.66,.32)*glut*.3;
  float nass=smoothstep(.02,.14,e2)*smoothstep(.36,.14,e2)*step(.001,b);
  c+=c*nass*.22;
  float z=v.x+v.y*.35-zeit;c+=vec3(1.,.93,.8)*exp(-z*z*260.)*.4*spray*c.r;
  float r=0.;for(int i=1;i<6;i++)r+=max(al-texture2D(maske,v+vec2(-.0011,-.0018)*float(i)).r,0.);
  c+=vec3(1.,.74,.4)*r*.2*tor*(.25+c);
  gl_FragColor=vec4(c*al,al);
}`;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); 
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  for (const u of ['rost', 'grund', 'lack', 'maske', 'a', 'b', 'licht', 'tor', 'zeit', 'lampe']) U[u] = gl.getUniformLocation(pr, u);
}
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function boot() {
  if (!gl) return;
  program();
  const names = ['rost', 'grund', 'lack', 'maske'];
  const imgs = await Promise.all(names.map(n => load(`assets/img/werkstatt/ford-${n}.webp`)));
  gl0.width = imgs[0].naturalWidth; gl0.height = imgs[0].naturalHeight; gl.viewport(0, 0, gl0.width, gl0.height);
  imgs.forEach((im, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(U[names[i]], i);
  });
  ready = true; truck.classList.add('is-gl');
}
const draw = o => {
  if (!ready) return;
  gl.uniform1f(U.a, o.a); gl.uniform1f(U.b, o.b); gl.uniform1f(U.licht, o.licht); gl.uniform1f(U.tor, o.tor); gl.uniform1f(U.zeit, o.zeit);
  gl.uniform2f(U.lampe, o.lx, o.ly);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
};

/* ---------- Staub, Funken, Farbnebel, Rauch ---------- */
const c = fx.getContext('2d');
let W, H, parts = [], tw, th, tx, ty;
const dust = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: .5 + Math.random() * 1.6, s: .2 + Math.random(), f: Math.random() * 6 }));
const puffImg = (() => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(.5, 'rgba(255,255,255,.2)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return k; })();
const tint = col => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'); g.drawImage(puffImg, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 128, 128); return k; };
const SMOKE = tint('#b9aa9a'), PAINT = tint('#c9432c'), GRIT = tint('#b97b4c');
function measure() {
  W = stage.clientWidth; H = stage.clientHeight;
  const d = Math.min(devicePixelRatio || 1, 1.5); fx.width = W * d; fx.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
  tw = truck.offsetWidth; th = truck.offsetHeight; tx = truck.offsetLeft; ty = truck.offsetTop;
}
const edge = (v, col) => { // Punkt auf der wandernden Kante
  const y = .3 + Math.random() * .5, x = clamp((v * 1.2 - .06 - (1 - y) * .1 - col) / .77, .06, .95);
  return [tx + tw * x, ty + th * y];
};
function sparks(v, n) { for (let i = 0; i < n; i++) { const [x, y] = edge(v, 0), k = 3 + Math.random() * 9, w = -.2 - Math.random() * 1.5; parts.push({ t: 's', x, y, vx: Math.cos(w) * k * (Math.random() < .3 ? -1 : 1), vy: Math.sin(w) * k, l: 1, d: .022 + Math.random() * .03 }); } }
function cloud(img, x, y, r, vx, vy, d, o) { parts.push({ t: 'c', img, x, y, r, vx, vy, l: 1, d, o }); }
function effects(p, dt, now) {
  c.clearRect(0, 0, W, H);
  c.fillStyle = '#ffdca0';
  const q = 1 - ramp(p, .86, .95);
  for (const m of dust) {
    m.y -= .00006 * m.s * dt; if (m.y < 0) m.y = 1;
    const x = (m.x + Math.sin(now / 4000 * m.s + m.f) * .02) * W;
    c.globalAlpha = q * (.18 + .3 * Math.abs(Math.sin(now / 1700 * m.s + m.f)));
    c.beginPath(); c.arc(x, m.y * H, m.r, 0, 7); c.fill();
  }
  const f = dt / 16.7;
  parts = parts.filter(s => (s.l -= s.d * f) > 0);
  for (const s of parts) {
    if (s.t === 's') {
      s.vy += .42 * f; s.x += s.vx * f; s.y += s.vy * f;
      c.globalAlpha = Math.min(1, s.l * 1.6); c.strokeStyle = s.l > .55 ? '#fff0b8' : '#ff9a3c'; c.lineWidth = 1.7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 1.7, s.y - s.vy * 1.7); c.stroke();
    } else {
      s.x += s.vx * f; s.y += s.vy * f; s.r *= 1 + .012 * f;
      c.globalAlpha = s.o * Math.sin(Math.PI * Math.min(1, s.l)); c.drawImage(s.img, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    }
  }
  c.globalAlpha = 1;
}

/* ---------- Ablauf ---------- */
const steps = [...document.querySelectorAll('.wk-step')].map(e => ({ e, a: +e.dataset.a, b: +e.dataset.b }));
const rail = [...document.querySelectorAll('.wk-rail li')], RAIL = [[.1, .28], [.28, .49], [.49, .7], [.7, .9]];
let P = null, last = 0, mx = .5, my = .4, gx = .5, gy = .4;
stage.addEventListener('pointermove', e => { mx = clamp((e.clientX - tx) / tw); my = clamp((e.clientY - stage.getBoundingClientRect().top - ty) / th); });
const text = $('.wk-text'), barn = $('.wk-barn'), zu = $('.wk-zu'), torl = $('.wk-torl'), torr = $('.wk-torr'), dark = $('.wk-dark'), flood = $('.wk-flood'), lamps = [...document.querySelectorAll('.wk-lamp')];
lamps.forEach((l, i) => { l.style.left = LAMPS[i][0] * 100 + '%'; l.style.top = LAMPS[i][1] * 100 + '%'; });

function scene(p, dt, now, speed) {
  const a = smooth(ramp(p, .29, .48)), b = smooth(ramp(p, .5, .69));
  const found = smooth(ramp(p, .05, .17)), tor = smooth(ramp(p, .7, .82)), run = ramp(p, .72, .75), go = ramp(p, .85, .985);
  gx = mix(gx, mx, .08); gy = mix(gy, my, .08);
  draw({ a, b, licht: mix(.04, .78, found) + .3 * tor, tor, zeit: mix(-.3, 1.8, ramp(p, .66, .8)), lx: gx, ly: gy });
  dark.style.opacity = (1 - .62 * found) * (1 - tor);
  barn.style.transform = `translate3d(0,${(1 - found) * 1.5}vh,0) scale(${(1 + .06 * p + go * .1).toFixed(4)})`;
zu.style.opacity = 1 - smooth(ramp(p, .73, .82)); torl.style.filter = torr.style.filter = `brightness(${(1 - tor * .55).toFixed(2)})`;
  torl.style.transform = `perspective(1100px) rotateY(${(tor * 86).toFixed(2)}deg)`; torr.style.transform = `perspective(1100px) rotateY(${(-tor * 86).toFixed(2)}deg)`;
  torl.style.visibility = torr.style.visibility = tor > .995 ? 'hidden' : 'visible';
  const ease = go * go * (1.6 - .6 * go), wide = W >= 900;
  const shake = calm ? 0 : run * Math.sin(now / 24) * 1.5 * (1 - go * .5), rock = go ? Math.sin(go * 34) * .55 : 0;
  truck.style.transform = `translate3d(${(-ease * W * (wide ? .74 : 1.15)).toFixed(1)}px,${(ease * H * .62 + shake).toFixed(1)}px,0) rotate(${rock.toFixed(2)}deg) scale(${(1 + ease * 1.25).toFixed(4)})`;
  const on = run > .5 ? (p < .765 && Math.sin(now / 38) > .2 ? .25 : 1) : 0;
  lamps.forEach((l, i) => l.style.opacity = on);
  text.style.setProperty('--scrim', (1 - ramp(p, .87, .92)).toFixed(3));
  flood.style.opacity = smooth(ramp(p, .9, 1));
  if (!calm) {
    if (a > .02 && a < .98 && speed > .00004) { sparks(a, Math.min(14, 4 + speed * 9000 | 0)); if (Math.random() < .3) { const [x, y] = edge(a, 0); cloud(GRIT, x, y, 40 + Math.random() * 50, .5, .4, .014, .3); } }
    if (b > .02 && b < .98 && speed > .00004) { const [x, y] = edge(b, 0); cloud(PAINT, x + 20, y, tw * .06 + Math.random() * tw * .06, 1.1, -.2, .02, .34); }
    if (run > .1 && go < .6 && Math.random() < .2 * dt / 16.7) cloud(SMOKE, tx + tw * PIPE[0] - ease * W * .74 , ty + th * PIPE[1] + ease * H * .3, tw * .02 + Math.random() * 8, 1.4 + Math.random() * 1.4, -.5 - Math.random() * .8, .011, .7);
    effects(p, dt, now);
  }
  for (const s of steps) {
    const i = s.a < 0 ? 1 : smooth(ramp(p, s.a - .015, s.a + .02)), o = smooth(ramp(p, s.b - .015, s.b + .015));
    s.e.style.opacity = i * (1 - o); s.e.style.transform = `translate3d(0,${((1 - i) * 60 - o * 60).toFixed(1)}px,0)`;
    s.e.style.visibility = i * (1 - o) < .01 ? 'hidden' : 'visible';
  }
  rail.forEach((l, i) => { const v = ramp(p, ...RAIL[i]); l.style.setProperty('--v', v.toFixed(3)); l.classList.toggle('on', v > 0); l.parentNode.style.opacity = 1 - ramp(p, .9, .94); });
}

/* ---------- Überspringen: kurz abblenden und direkt beim Fuhrpark landen ---------- */
$('.wk-skip').addEventListener('click', e => {
  e.preventDefault(); e.stopPropagation();
  const ziel = $('#fuhrpark'), blende = document.createElement('div'); blende.className = 'wk-blende'; document.body.append(blende);
  const zeig = (von, bis) => blende.animate({ opacity: [von, bis] }, { duration: calm ? 0 : 220, fill: 'forwards', easing: 'ease' }).finished;
  zeig(0, 1).then(() => {
    const l = window.v2Lenis; if (l) { l.stop(); l.start(); }
    try { history.pushState(null, '', '#fuhrpark'); } catch {} ziel.scrollIntoView({ behavior: 'instant' });
    ziel.tabIndex = -1; ziel.focus({ preventScroll: true });
    return new Promise(ok => setTimeout(ok, 60));
  }).then(() => zeig(1, 0)).finally(() => blende.remove());
});

/* ---------- Fahrzeugliste fliegt ein ---------- */
const rows = [...document.querySelectorAll('.fp-list li')];

function loop(now) {
  const dt = Math.min(50, now - last || 16); last = now;
  const r = wk.getBoundingClientRect(), goal = clamp(-r.top / (r.height - H));
  if (r.bottom > -100) {
    const before = P ?? goal; P = P === null || Math.abs(goal - P) > .3 ? goal : mix(P, goal, 1 - Math.pow(.86, dt / 16.7));
    scene(P, dt, now, Math.abs(P - before) / dt * 16.7);
  }
  for (const l of rows) { const t = l.getBoundingClientRect().top; if (t < H * 1.3) l.style.setProperty('--q', smooth(clamp((H - t) / (H * .24))).toFixed(3)); }
  requestAnimationFrame(loop);
}
measure(); addEventListener('resize', measure);
gl0.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; truck.classList.remove('is-gl'); });
gl0.addEventListener('webglcontextrestored', () => boot().then(() => calm && scene(.8, 16, 0, 0)));
boot().then(() => {
  if (calm) { measure(); scene(.8, 16, 0, 0); return; }
}).catch(e => console.error(e));
if (!calm) requestAnimationFrame(loop);
}
