// Shader der Drehansicht. Das Tageslicht (Himmel, Sonne, Rückstrahlung vom Boden) ist an jedem Netzpunkt eingerechnet,
// hier kommen nur noch Farbe, Lack, Chrom, Glas und die Spiegelungen dazu. Achsen: x vorn, y links, z oben, Meter.

const GEMEINSAM = `#version 300 es
precision highp float; precision highp int; precision highp samplerCube;
uniform vec3 uCam, uW; uniform float uExp, uAbend;
uniform samplerCube uEnv; uniform sampler2D uFloor, uFloorC, uNoise; uniform vec4 uFl; uniform vec3 uBoden;
uniform vec4 uBlau; uniform float uLicht; uniform vec2 uRes;
const vec3 SUN = vec3(.56685, .44287, .69466), SUNC = vec3(1., .955, .87);
const vec3 NACHT = vec3(.205, .228, .330), LAMPE = vec3(.335, 0., 2.012);   // Abendlicht, Mitte des Blaulichts
float blendung = 1.;

vec3 tag(){ return mix(vec3(1.), NACHT, uAbend); }
vec3 himmel(vec3 d, float lod){ vec3 c = textureLod(uEnv, d, lod).rgb; return pow(c, vec3(2.2)) * 4.6; }
// Abendrot über dem Horizont, nur dort wo Himmel ist
vec3 abendrot(vec3 d, vec3 c){ float a = max(dot(normalize(d.xy + 1e-5), vec2(-.77, .64)), 0.), h = max(d.z, 0.); return uAbend * smoothstep(.22, .75, c.g) * (vec3(1., .36, .10) * (.05 + .42*a*a) * exp(-h*11.) + vec3(.50, .22, .26) * (.04 + .13*a) * exp(-h*4.)); }
vec3 daemmer(vec3 c){ return mix(c, vec3(dot(c, vec3(.25, .6, .15))), .55 * uAbend) * tag(); }
vec3 umgebung(vec3 d, float r){ vec3 c = himmel(d, 7. * pow(r, .4545)); return daemmer(c) + abendrot(d, c) * (1. - .8*r); }
// Sonne als weicher Lichtfleck, je nach Rauheit breiter
vec3 sonne(vec3 d, float r){ float a = r*r, s = .01714 + 2.*a*a; return (1. - uAbend) * blendung * SUNC * (26. * .01714 / s) * exp(-(1. - dot(d, SUN)) / s); }

// Licht auf dem Boden mit dem Schatten des Wagens (drei Zustände: Heck zu, Heck offen, Pumpe draussen)
vec3 bodenLicht(vec2 p, float lod){
  vec2 uv = (p - uFl.xy) / uFl.zw; vec3 s = textureLod(uFloor, uv, lod).rgb; float l = dot(s*s, uW) * 1.1;
  vec4 c = textureLod(uFloorC, uv, max(lod - 3., 0.)) * 2.; vec2 k = mix(c.xy, c.zw, uW.z);
  vec2 e = smoothstep(vec2(0.), vec2(.06), uv) * smoothstep(vec2(1.), vec2(.94), uv); float m = e.x * e.y;
  return mix(vec3(1.), l * vec3(k.x, 1., k.y), m);
}
// Blaulicht: zwei umlaufende Lichtkegel. Das Dach wirft Schatten, nach hinten versperrt die Leiter den Weg
vec3 blaulicht(vec3 P, vec3 N){
  if(uBlau.w <= 0.) return vec3(0.);
  vec3 l = LAMPE - P; float d2 = dot(l, l), w = length(l.xy); vec2 h = -l.xy / max(w, .01); l *= inversesqrt(d2); float f = atan(h.y, h.x) - uBlau.x, k = pow(abs(cos(f)), 14.);
  float v = max(h.x, 0.), r = max(-h.x, 0.), frei = 1. / (v*v/2.1 + h.y*h.y/5.2 + r*r/13.), s = P.z > 1.6 ? smoothstep(1.70, 1.82, P.z) : P.z < .02 ? smoothstep(frei*.8, frei*1.25, w) : 0.;
  return vec3(.02, .10, 1.) * (k * s * max(dot(N, l), 0.) * uBlau.w * mix(1., 7., uAbend) / (d2 + .05));
}
// Scheinwerfer: zwei Lichtkegel nach vorn
vec3 scheinwerfer(vec3 P, vec3 N){
  if(uLicht <= 0.) return vec3(0.); vec3 s = vec3(0.);
  for(int i = 0; i < 2; i++){ vec3 l = vec3(1.045, i == 0 ? .488 : -.488, .74) - P; float d2 = dot(l, l); l *= inversesqrt(d2); vec3 a = vec3(-.9965, 0., .083);
    float c = max(dot(l, a), 0.); s += pow(c, 60.) * max(dot(N, l), 0.) / (d2 + .05); }
  return vec3(1., .84, .58) * s * uLicht * mix(12., 210., uAbend);
}
// Spiegelung in Richtung R von Punkt P aus. Nach unten wird der Boden mit Schatten getroffen
vec3 spiegel(vec3 P, vec3 R, float r){
  vec3 c = umgebung(R, r) + sonne(R, r);
  float k = smoothstep(0., -.015 - .5*r, R.z) * smoothstep(.6, .35, r);
  if(k > 0.){ float t = P.z / max(-R.z, .02); vec2 q = P.xy + R.xy * t; float lod = clamp(log2(max(t * (.004 + 2.2*r*r) / .0125, .001)), 0., 7.); vec3 b = bodenLicht(q, lod) * uBoden * tag(); if(uLicht*uAbend > 0.) b += scheinwerfer(vec3(q, 0.), vec3(0., 0., 1.)) * .068; c = mix(c, b, k); }
  return c;
}
vec3 ton(vec3 c){                                   // Khronos PBR Neutral
  float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25*x*x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); const float s = .76, d = 1. - s;
  if(p >= s){ float n = 1. - d*d / (p + d - s); c *= n / p; c = mix(c, vec3(n), 1. - 1. / (.15*(p - n) + 1.)); } return c; }
float korn(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
uniform vec2 uKopf;   // Verlauf hinter der Überschrift wie ein Grauverlaufsfilter: dämpft nur Helles (Himmel), Bäume und Lack bleiben. Stärke, Höhe als Anteil des Bildes
vec3 bild(vec3 c){ vec2 q = gl_FragCoord.xy / uRes * 2. - 1.; float k = clamp((1. - q.y) * .5 / max(uKopf.y, .001), 0., 1.); c *= uExp * (1. - .11*dot(q, q)); c = ton(c / (1. + uKopf.x * pow(1. - k*k, 1.5) * dot(c, vec3(.2126, .7152, .0722)))); c = clamp(c, 0., 1.); c = mix(c*12.92, 1.055*pow(max(c, 1e-6), vec3(1./2.4)) - .055, step(.0031308, c)); return c + (korn(gl_FragCoord.xy) - .5) / 255.; }
`;

export const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec4 aPos; layout(location=1) in vec2 aNrm; layout(location=2) in vec2 aUV;
layout(location=3) in vec4 aE0; layout(location=4) in vec4 aB0;
#ifdef DYN
layout(location=5) in vec4 aE1; layout(location=6) in vec4 aB1; layout(location=7) in vec4 aE2; layout(location=8) in vec4 aB2;
#endif
uniform mat4 uVP, uM; uniform vec3 uLo, uSz, uW; uniform float uEmax; uniform vec4 uMat[MATS*2], uUV;
out vec3 vP; centroid out vec3 vN, vE, vBent, vOcc; centroid out float vAO; out vec2 vUV; flat out vec4 vM0, vM1;
vec3 od(vec2 e){ vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y)); if(v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.); return normalize(v); }
vec3 okk(vec2 c){ float r = c.x*c.x*2.; return r * vec3(1., 1. - c.y, 1. - c.y); }
void main(){
  vec3 n = od(aNrm / 2047.), p = uLo + aPos.xyz * uSz; int id = int(aPos.w * 65535. + .5);
  vec4 w = uM * vec4(p, 1.); vP = w.xyz; vN = mat3(uM) * n; vUV = uUV.xy + aUV * uUV.zw;
#ifdef DYN
  vE = (aE0.rgb*aE0.rgb*uW.x + aE1.rgb*aE1.rgb*uW.y + aE2.rgb*aE2.rgb*uW.z) * uEmax; vAO = dot(vec3(aE0.a, aE1.a, aE2.a), uW);
  vBent = mat3(uM) * (od(aB0.xy*2.0079 - 1.)*uW.x + od(aB1.xy*2.0079 - 1.)*uW.y + od(aB2.xy*2.0079 - 1.)*uW.z); vOcc = okk(aB0.zw)*uW.x + okk(aB1.zw)*uW.y + okk(aB2.zw)*uW.z;
#else
  vE = aE0.rgb*aE0.rgb*uEmax; vAO = aE0.a; vBent = mat3(uM) * od(aB0.xy*2.0079 - 1.); vOcc = okk(aB0.zw);
#endif
  vM0 = uMat[id*2]; vM1 = uMat[id*2+1]; gl_Position = uVP * w;
}`;

export const FS = GEMEINSAM + `
in vec3 vP; centroid in vec3 vN, vE, vBent, vOcc; centroid in float vAO; in vec2 vUV; flat in vec4 vM0, vM1; out vec4 o;
uniform sampler2D uBase, uNrm; uniform vec4 uTex; uniform vec2 uRep;
// Anteil der Spiegelung, der nicht vom Wagen selbst verdeckt ist (Kegel um die freie Richtung)
float frei(vec3 R, float r, float ao, vec3 b){
  float s = max(.20, r*1.25), v = acos(sqrt(clamp(1. - ao, 0., 1.))) + s*1.25*smoothstep(.72, .985, ao), d = acos(clamp(dot(b, R), -1., 1.));
  float a = abs(v - s), t = clamp((d - a) / max(v + s - a, .001), 0., 1.); return (1. - t*t*(3. - 2.*t)) * min(1., (1. - cos(min(v, 1.57))) / (1. - cos(s)));
}
vec2 ab(float r, float nv){ vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(q.x*q.x, exp2(-9.28*nv)) * q.x + q.y; return vec2(-1.04, 1.04) * a + q.zw; }
void main(){
  vec3 V = normalize(uCam - vP), N = normalize(vN), E = vE, col = vM0.rgb; float ao = vAO, rough = vM0.a, metal = vM1.x, coat = vM1.y, spec = vM1.z, art = vM1.w;
  if(dot(N, V) < 0.){ if(gl_FrontFacing) N = normalize(N - V*dot(N, V)*1.02); else { N = -N; E *= .18; ao *= .25; } }
  if(art > 5.5){ float px = length(dFdx(vP)) + length(dFdy(vP)), t = smoothstep(.0035, .0100, px); col = mix(col, vec3(.40, .0068, .0055), t); spec = mix(spec, .1, t); coat = t; }      // schmaler Schriftschatten: aus der Ferne wie der Lack, sonst flimmert er
  vec3 G = N;
#ifdef TEX
  vec2 uv = vUV * uRep, su = vec2(uv.x, 1. - uv.y);
  if(uTex.x > 0.){ vec4 b = texture(uBase, su); col *= pow(b.rgb, vec3(2.2)); }
  if(uTex.y > 0.){ vec3 m = texture(uNrm, su).xyz * 2. - 1.; m.xy *= uTex.y; vec3 a = dFdx(vP), b = dFdy(vP); vec2 u = dFdx(uv), w = dFdy(uv); vec3 c = cross(b, N), d = cross(N, a), T = c*u.x + d*w.x, B = c*u.y + d*w.y; float k = max(dot(T, T), dot(B, B)); if(k > 0.){ k = inversesqrt(k); N = normalize(T*k*m.x + B*k*m.y + N*m.z); } }
#endif
  // Kanten nicht flimmern lassen: starke Krümmung im Pixel macht die Spiegelung weicher
  vec3 dx = dFdx(N), dy = dFdy(N); float kr = min(.5*(dot(dx, dx) + dot(dy, dy)), .10); 
  vec3 b = normalize(vBent + N*1e-3); vec3 C = N;
  if(art > .5 && art < 2.5){                          // Lack und Chrom: feine Wellen im Blech und Lackstruktur
    vec2 p = vec2(vP.x + vP.y*.83, vP.z + vP.y*.21 + vP.x*.05); vec2 g = (texture(uNoise, p*.62).rg - .5) * .0075; if(art < 1.5) g += (texture(uNoise, p*9.).rg - .5) * .0050;
    vec3 T = normalize(cross(vec3(.12, .2, 1.), N)); C = normalize(N + T*g.x + cross(N, T)*g.y); }
  float nv = max(dot(N, V), .02); vec3 R = reflect(-V, C); float hz = clamp(1. + 1.4*dot(R, G), 0., 1.); hz *= hz;
  E += (blaulicht(vP, N) + scheinwerfer(vP, N)*ao) / max(tag(), .02);
  vec3 dif = col * (1. - metal) * E * (1./3.14159265), F0 = mix(vec3(.04*spec*2.), col, metal);
  float r1 = sqrt(sqrt(min(rough*rough*rough*rough + kr*2., 1.))); vec2 k1 = ab(r1, nv); float f1 = frei(R, r1, ao, b) * hz;
  vec3 s1 = mix(vOcc * tag(), spiegel(vP, R, r1), f1) * (F0*k1.x + k1.y*min(1., spec*2.)); dif *= tag();
  vec3 c = dif + s1;
  if(coat > 0.){ float rc = sqrt(sqrt(min(3e-6 + kr*2., 1.))), nc = max(dot(C, V), .02), F = (.04 + .96*pow(1. - nc, 5.)) * coat, fc = frei(R, rc, ao, b) * hz; c = c*(1. - F) + mix(vOcc * tag(), spiegel(vP, R, rc), fc) * F; }
  if(art > 2.5 && art < 3.5) c += vec3(1., .88, .66) * uLicht * 2.6 * (.35 + .65*nv);       // Reflektor
  if(art > 3.5 && art < 4.5) c += col * 1.6 * tag();                                                   // Tageslicht durch die Lüftungsschlitze
  if(art > 4.5 && art < 5.5) c += vec3(1., .012, .010) * uLicht * step(.5, vP.z) * mix(.10, .62, uAbend) * (.35 + .65*nv);         // Rücklichter
  o = vec4(bild(c), 1.);
}`;

// Glas: spiegelt aussen, dämpft ganz leicht; Farbe schon mit Deckung malgenommen
export const FS_GLAS = GEMEINSAM + `
in vec3 vP; centroid in vec3 vN, vE, vBent, vOcc; centroid in float vAO; in vec2 vUV; flat in vec4 vM0, vM1; out vec4 o;
void main(){
  blendung = .22; vec3 V = normalize(uCam - vP), N = normalize(vN); float aussen = 1.; if(dot(N, V) < 0.){ N = -N; aussen = .06; }
  vec2 p = vec2(vP.x + vP.y*.83, vP.z + vP.y*.21); vec2 g = (texture(uNoise, p*.45).rg - .5) * .006; vec3 T = normalize(cross(vec3(.12, .2, 1.), N)); N = normalize(N + T*g.x + cross(N, T)*g.y);
  float nv = max(dot(N, V), .02), F = .04 + .96*pow(1. - nv, 5.); F = 2.*F / (1. + F); vec3 R = reflect(-V, N);
  float s = smoothstep(0., .5, vAO) * aussen; vec3 c = spiegel(vP, R, .0) * F * s; c = bild(c); float a = clamp(F*s + vM1.w, 0., 1.);
  o = vec4(c * step(.0001, s), a);
}`;

// Blaue Haube: erst filtern (multiplizieren), dann Glanz und Streulicht dazu
export const FS_HAUBE = GEMEINSAM + `
in vec3 vP; centroid in vec3 vN, vE, vBent, vOcc; centroid in float vAO; in vec2 vUV; flat in vec4 vM0, vM1; out vec4 o; uniform float uLauf;
void main(){
  vec3 V = normalize(uCam - vP), N = normalize(vN); float inn = 0.; if(dot(N, V) < 0.){ N = -N; inn = 1.; } float nv = max(dot(N, V), .03);
  if(uLauf < .5){ float d = 1. / (.28 + nv); o = vec4(pow(vec3(.10, .20, .86), vec3(.72*d)), 1.); return; }
  float F = .045 + .955*pow(1. - nv, 5.); vec3 R = reflect(-V, N), c = vec3(0.); if(inn < .5) c = spiegel(vP, R, .0) * F; c += vec3(.004, .020, .30) * vE * .11 * tag();
  float f = atan(vP.y, vP.x - LAMPE.x) - uBlau.x, k = pow(abs(cos(f)), 10.); c += vec3(.05, .20, 1.6) * uBlau.w * (.10 + 1.1*k) * .55; o = vec4(bild(c) - korn(gl_FragCoord.xy)/255. + .5/255., 1.);
}`;

// Hintergrund: Boden bis zum Horizont, darüber der unscharfe Himmel
export const VS_BG = `#version 300 es
out vec2 vQ; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vQ = p; gl_Position = vec4(p, .99999, 1.); }`;
export const FS_BG = GEMEINSAM + `
in vec2 vQ; out vec4 o; uniform mat4 uInv; uniform sampler2D uBand;
// weiches Vergrössern (kubisch, vier Zugriffe), damit in der Unschärfe keine Pixel zu sehen sind
vec3 weichBand(vec2 uv){
  vec2 s = vec2(4096., 512.), p = uv * s - .5, i = floor(p), f = p - i, e = 1. - f, a = e*e*e/6., d = f*f*f/6., b = (4. - 6.*f*f + 3.*f*f*f)/6., c = 1. - a - b - d, g = a + b, h = c + d, u = (i - .5 + b/g) / s, v = (i + 1.5 + d/h) / s;
  return (textureLod(uBand, u, 0.).rgb*g.x + textureLod(uBand, vec2(v.x, u.y), 0.).rgb*h.x)*g.y + (textureLod(uBand, vec2(u.x, v.y), 0.).rgb*g.x + textureLod(uBand, v, 0.).rgb*h.x)*h.y;
}
void main(){
  vec4 a = uInv * vec4(vQ, 1., 1.); vec3 d = normalize(a.xyz / a.w - uCam);
  // Landschaft unscharf, wie auf einem Foto mit offener Blende; das Rauschen verhindert Streifen im Himmel
  vec2 z = vec2(korn(gl_FragCoord.xy), korn(gl_FragCoord.yx + 17.)) - .5; vec2 uv = vec2(.5 + atan(d.y, d.x) / 6.2831853, (radians(30.) - asin(clamp(d.z, -1., 1.))) / radians(45.)) + z / vec2(4096., 512.);
  vec3 h = pow(weichBand(uv), vec3(2.2)) * 2.6, c = daemmer(h) + abendrot(d, h);
  if(d.z < 0.){
    float t = -uCam.z / d.z; vec2 p = uCam.xy + d.xy * t; float w = length(p - vec2(-1., 0.));
    float n1 = texture(uNoise, p*.9).b, n2 = texture(uNoise, p*.131 + .3).a, n3 = texture(uNoise, p*3.7 + .7).b, n4 = texture(uNoise, p*.047 + .1).a; float k = 1. + (n1 - .5)*.22 + (n2 - .5)*.16 + (n3 - .5)*.40 + (n4 - .5)*.14;
    vec3 L = bodenLicht(p, 0.) * uBoden * tag() + (blaulicht(vec3(p, 0.), vec3(0., 0., 1.)) + scheinwerfer(vec3(p, 0.), vec3(0., 0., 1.))) * .068;
    k = mix(k, 1., smoothstep(6., 20., t)); c = mix(L * k, c, smoothstep(12., 44., w)); }
  o = vec4(bild(c), 1.);
}`;

// Lichtschein der Lampen
export const VS_SCHEIN = `#version 300 es
uniform mat4 uVP; uniform vec4 uS; uniform vec2 uAsp; out vec2 vQ; void main(){ vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1))*2. - 1.; vQ = q; vec4 p = uVP * vec4(uS.xyz, 1.); p.xy += q * uS.w * uAsp; p.z -= .004*p.w; gl_Position = p; }`;
export const FS_SCHEIN = `#version 300 es
precision highp float; in vec2 vQ; out vec4 o; uniform vec4 uF; void main(){ float r = length(vQ); float a = pow(max(1. - r, 0.), 2.6) + .5*pow(max(1. - r*3., 0.), 2.); o = vec4(uF.rgb * a * uF.a, 0.); }`;

// Bild weiterreichen, zum Mitteln der Standbilder
export const FS_KOPIE = `#version 300 es
precision highp float; uniform highp sampler2D uBild; uniform float uTeil; out vec4 o; void main(){ o = vec4(texelFetch(uBild, ivec2(gl_FragCoord.xy), 0).rgb * uTeil, 1.); }`;
