/** How the map is lit and drawn. One sun with real shadows, a bright sky, studs drawn on the parts. */
const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

/** Puts one corner of a part into the world. "uSide" 0 draws the theme that goes, 1 the one that comes. */
const PART = `
in vec3 aSign;   // which corner, -1 to 1
in vec3 aNor;    // way out of the rounded edge
in vec4 iAt;     // place, radius
in vec4 iTurn;
in vec4 iSize;   // size, taper
in vec4 iColor;  // colour, material
in vec4 iMore;   // motion, phase, how, shape
uniform float uTime, uWave, uSide, uFirst;
uniform vec2 uFrom;
uniform vec3 uHand;
vec3 turned(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

/** How far this part is in, 0 to 1 and a little over it: everything pops up with a bounce. */
float grown(float dist) {
  if (iMore.z > .5 && iMore.z < 1.5 && uFirst < .5) return 1.;
  if (iMore.z > 1.5 && uFirst < .5) {
    // Stands in every theme: one is swapped for the other while it hops
    float t = (uWave - dist) / 9.;
    return uSide > .5 ? step(0., t) * (1. + .16 * exp(-t * 3.) * sin(t * 9.)) : step(t, 0.);
  }
  float late = dist + iMore.y * 7.;
  if (uSide > .5) {
    float t = clamp((uWave - late) / 17., 0., 1.);
    return t <= 0. ? 0. : 1. - exp(-6. * t) * cos(t * 11.) * (1. - t);
  }
  return 1. - smoothstep(0., 9., uWave - late + 6.);
}

vec3 stand(out vec3 nor, out vec3 local, out float dist) {
  dist = distance(iAt.xz, uFrom);
  float g = grown(min(dist, 120.));
  vec3 halfSize = iSize.xyz * .5;
  float r = iAt.w;
  vec3 inner = iMore.w > 1.5 ? halfSize : iMore.w > .5 ? vec3(halfSize.x - r, halfSize.y - r, halfSize.z - r) : halfSize - r;
  vec3 p = iMore.w > 1.5 ? aSign * halfSize : aSign * inner + aNor * r;
  vec3 n = iMore.w > 1.5 ? normalize(aNor / max(iSize.xyz, .01)) : aNor;
  float up = p.y / iSize.y + .5;
  float narrow = mix(1., iSize.w, up);
  p.xz *= narrow;
  n.y += (1. - iSize.w) * dot(abs(n.xz), iSize.xz) / iSize.y * .5;
  local = p;
  vec3 at = iAt.xyz;
  if (iMore.x > 2.5) { float a = uTime * 1.7 + iMore.y * 6.28; p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; n.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * n.xz; }
  p = turned(iTurn, p) * g;
  nor = normalize(turned(iTurn, normalize(n)));
  if (iMore.x > .5 && iMore.x < 1.5) {
    float h = max(0., at.y + p.y);
    at.x += sin(uTime * 1.2 + iMore.y * 6.28 + h * .13) * min(h, 30.) * .02;
    at.z += cos(uTime * .9 + iMore.y * 9. + h * .1) * min(h, 30.) * .012;
  } else if (iMore.x > 1.5 && iMore.x < 2.5) at.y += sin(uTime * .8 + iMore.y * 6.28) * .8;
  // Parts grow out of the ground and hop when the wave runs through
  at.y = mix(min(at.y, 0.), at.y, clamp(g, 0., 1.2));
  return at + p;
}
`;

export const PART_VS = `${HEAD}${PART}
uniform mat4 uCam, uSun;
out vec3 vAt, vNor, vLocal, vColor, vHalf, vLocalNor;
out vec4 vShade;
flat out float vMaterial, vBig, vRadius;
void main() {
  float dist;
  vAt = stand(vNor, vLocal, dist);
  vLocalNor = aNor;
  vHalf = iSize.xyz * .5;
  vColor = iColor.rgb * (1. + (iMore.y - .5) * .05);
  vMaterial = iColor.w;
  vBig = iMore.z;
  vRadius = iAt.w;
  vShade = uSun * vec4(vAt + vNor * .16, 1);
  gl_Position = uCam * vec4(vAt, 1);
}`;

export const SHADE_VS = `${HEAD}${PART}
uniform mat4 uSun;
flat out float vSkip;
void main() {
  vec3 n, l;
  float d;
  vec3 at = stand(n, l, d);
  vSkip = iColor.w > 2.5 && iColor.w < 3.5 || iAt.y > 60. ? 1. : 0.;
  gl_Position = vSkip > .5 ? vec4(2, 2, 2, 1) : uSun * vec4(at, 1);
}`;
export const SHADE_FS = `${HEAD}
flat in float vSkip;
void main() { if (vSkip > .5) discard; }`;

const AIR = `
uniform vec3 uSkyTop, uSkyLow, uSunColor, uAmbient, uGround, uEye, uSunAt;
uniform vec2 uFog;
uniform float uKind, uTime;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float clouds(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
vec3 finish(vec3 c) {
  // Bright, but nothing burns out: only the last part of the range bends
  vec3 x = c;
  float top = max(x.r, max(x.g, x.b));
  if (top > .7) x *= (.7 + .3 * (1. - exp(-(top - .7) / .3))) / top;
  return pow(max(x, 0.), vec3(1. / 2.2));
}
`;

export const PART_FS = `${HEAD}
precision highp sampler2DShadow;
${AIR}
uniform sampler2DShadow uShadow;
uniform float uTexel, uWave, uSide, uFirst;
uniform vec2 uFrom;
in vec3 vAt, vNor, vLocal, vColor, vHalf, vLocalNor;
in vec4 vShade;
flat in float vMaterial, vBig, vRadius;
out vec4 color;

float shade() {
  vec3 s = vShade.xyz * .5 + .5;
  vec2 far = abs(vShade.xy);
  if (max(far.x, far.y) > .98 || s.z > 1.) return 1.;
  float sum = 0.;
  float a = hash(gl_FragCoord.xy) * .5;
  for (int i = 0; i < 9; i++) {
    float t = float(i) * 2.399 + a, r = sqrt((float(i) + .5) / 9.) * 1.9;
    sum += texture(uShadow, vec3(s.xy + vec2(cos(t), sin(t)) * r * uTexel, s.z - .0007));
  }
  return mix(sum / 9., 1., smoothstep(.85, .98, max(far.x, far.y)));
}

void main() {
  float lime = 0.;
  if (vBig > .5 && vBig < 1.5) {
    // Too big to pop up: the wave uncovers it, with a bright rim
    float d = distance((floor(vAt.xz * .5) + .5) * 2., uFrom) - uWave; // in whole studs, like bricks being laid
    if (uSide > .5 ? d > 0. : d < 0.) discard;
    if (uSide > .5 && uFirst < .5) lime = .8 * smoothstep(-4., 0., d) + .12 * smoothstep(-18., 0., d);
    if (uSide > .5 && uFirst > .5) lime = .7 * smoothstep(-4., 0., d);
  }
  vec3 n = normalize(vNor), look = normalize(uEye - vAt), base = vColor;
  vec3 ln = abs(vLocalNor);
  float far = distance(uEye, vAt);

  // Coordinates on the face that looks at us
  vec2 on = ln.y > ln.x && ln.y > ln.z ? vLocal.xz : ln.x > ln.z ? vLocal.zy : vLocal.xy;
  float flat1 = smoothstep(.93, .99, max(ln.x, max(ln.y, ln.z)));
  float shine = .28, gloss = 42.;
  float bend = 0.;
  if (vMaterial > .5 && vMaterial < 1.5) {
    // Studs: raised squares with round corners, lit from above left, gone in the distance
    vec2 c = fract(on * .5) - .5;
    float px = fwidth(on.x) + fwidth(on.y);
    float here = flat1 * smoothstep(1.1, .25, px);
    vec2 q = abs(c) - .19;
    float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .1;
    float w = max(.05, px * .5);
    float body = 1. - smoothstep(-w * .5, w * .5, edge);
    vec2 dir = normalize(c + 1e-4) * smoothstep(-.09, 0., edge) * body;
    float relief = ln.y > .5 ? dot(dir, vec2(-.55, -.65)) : dot(dir, vec2(-.25, .85));
    float fall = (1. - body) * (1. - smoothstep(0., .13, length(max(abs(c - vec2(.035, ln.y > .5 ? .055 : -.055)) - .19, 0.)) - .1));
    base *= 1. + here * (body * .1 + relief * .34 - fall * .3);
  } else if (vMaterial > 3.5 && vMaterial < 4.5) {
    // Wood: boards with a grain along the long side
    vec2 g = vHalf.x >= vHalf.z ? on : on.yx;
    if (vHalf.y > max(vHalf.x, vHalf.z)) g = on.yx;
    float grain = noise(vec2(g.x * .5, g.y * 7.)) * .6 + noise(vec2(g.x * 1.7, g.y * 17.)) * .4;
    base *= .84 + grain * .3;
    shine = .08;
  } else if (vMaterial > 4.5) {
    vec2 w = ln.y > .6 ? vAt.xz * .32 + vec2(uTime * .25, uTime * .18) : vec2(vAt.x * .9, vAt.y * .16 + uTime * 1.5);
    float run = noise(w * 1.6) * .6 + noise(w * 3.7 + 4.) * .4;
    base = mix(base, vec3(.93, 1., 1.), smoothstep(.52, .72, run) * .75);
    shine = .5;
  }

  // The field has two tones, like mown grass
  if (vBig > .5 && vBig < 1.5 && n.y > .9) base *= mod(floor(vAt.x / 16. + .5) + floor(vAt.z / 16.), 2.) > .5 ? 1.07 : 1.;

  vec3 c;
  if (vMaterial > 1.5 && vMaterial < 2.5) {
    c = base * 1.12 + .1 * pow(max(0., dot(n, look)), 2.);
  } else {
    float sun = max(0., dot(n, uSunAt));
    float lit = sun > 0. ? shade() * sun : 0.;
    if (uKind == 1.) {
      // Under water light runs over everything in a net
      vec2 w = vAt.xz * .2 + vAt.y * .07;
      float net = pow(1. - abs(noise(w * 1.3 + uTime * .32) * 2. - 1.), 5.) + pow(1. - abs(noise(w * 1.9 - uTime * .27 + 9.) * 2. - 1.), 6.);
      lit *= .82 + net * .75;
    }
    float open = n.y * .5 + .5;
    // Close to the ground it gets a little darker, that seats things on it
    float seat = mix(.72, 1., smoothstep(0., 3.4, vAt.y + n.y * 3.)) * mix(1., .9 + .1 * smoothstep(-1., 1., vLocal.y / max(vHalf.y, .1)), 1. - ln.y);
    vec3 around = mix(uGround * .5, uAmbient * .74, open) * seat;
    c = base * (uSunColor * lit * 1.28 + around);
    vec3 h = normalize(look + uSunAt);
    c += uSunColor * pow(max(0., dot(n, h)), gloss) * shine * lit * .8;
    float rim = pow(1. - max(0., dot(n, look)), 4.);
    c += uAmbient * rim * (vBig > .5 && vBig < 1.5 ? .02 : .12);
    if (vMaterial > 2.5 && vMaterial < 3.5) {
      vec3 mirror = reflect(-look, n);
      vec3 sky = mix(uSkyLow, uSkyTop, clamp(mirror.y, 0., 1.));
      c = mix(base * (.35 + .5 * open), sky * 1.1, .3 + .55 * rim) + pow(max(0., dot(mirror, uSunAt)), 90.) * 1.6 + smoothstep(.35, .5, fract((vAt.x + vAt.y) * .055)) * smoothstep(.66, .5, fract((vAt.x + vAt.y) * .055)) * .12;
    }
  }
  vec3 dir = normalize(vAt - uEye);
  vec3 air = mix(uSkyLow, uSkyTop, smoothstep(.0, .75, dir.y));
  float fog = smoothstep(uFog.x, uFog.y, far);
  if (uKind == 0. && far > 150.) fog = .1;
  c = mix(c, air, fog * .92);
  c = mix(c, vec3(.36, 1., .075) * (.55 + .45 * dot(base, vec3(.33))), min(1., lime));
  color = vec4(finish(c), 1);
}`;

export const SKY_VS = `${HEAD}
out vec2 vUv;
void main() {
  vUv = vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1);
  gl_Position = vec4(vUv, 1, 1);
}`;
export const SKY_FS = `${HEAD}${AIR}
uniform mat3 uAxes;
uniform vec2 uTan;
uniform float uMuch;
in vec2 vUv;
out vec4 color;
void main() {
  vec3 d = normalize(uAxes[0] * vUv.x * uTan.x + uAxes[1] * vUv.y * uTan.y - uAxes[2]);
  vec3 c = mix(uSkyLow, uSkyTop, smoothstep(.0, .75, d.y));
  float sun = max(0., dot(d, uSunAt));
  if (uKind == 2.) {
    // A real sky: heaps of white clouds, darker below, brighter towards the sun
    vec2 p = d.xz / (d.y + .16) * 1.15 + uTime * .012;
    float much = clouds(p), lit = clouds(p + uSunAt.xz * .16);
    float there = smoothstep(.43, .62, much) * smoothstep(-.01, .1, d.y);
    vec3 cloud = mix(vec3(1.02), vec3(.62, .74, .9), clamp((lit - .4) * 1.8, 0., 1.) * .75);
    c = mix(c, cloud, there * .96);
    c += vec3(1., .9, .6) * pow(sun, 12.) * .16;
  } else if (uKind == 0.) {
    vec2 p = d.xy / (abs(d.z) + .3);
    c += vec3(.5, .2, .75) * pow(clouds(p * 2.1 + 3.), 2.6) * .8 + vec3(.1, .3, .7) * pow(clouds(p * 1.6 + 11.), 3.) * .7;
    vec2 g = p * 46.;
    vec2 i = floor(g);
    float h = hash(i);
    vec2 q = fract(g) - .5 - (vec2(hash(i + 3.), hash(i + 8.)) - .5) * .7;
    float s = step(.86, h) * smoothstep(.16, .0, length(q)) * (.55 + .45 * sin(uTime * (1. + h * 3.) + h * 90.));
    c += s * (.5 + h) * 1.5;
  } else {
    // Light falls through the water in slanting beams
    float a = d.x * 5. + d.y * 1.6;
    float beams = noise(vec2(a * 1.3 + uTime * .1, 1.)) * noise(vec2(a * 2.7 - uTime * .13, 5.));
    c += vec3(.55, .95, .9) * beams * smoothstep(-.05, .7, d.y) * 1.1;
  }
  color = vec4(finish(c), uMuch);
}`;

/** Light around neon, and what floats in the air of a theme. */
export const HALO_VS = `${HEAD}
in vec4 aSpot;  // place, size
in vec4 aTint;  // colour, 0 halo 1 star dust 2 bubble 3 firefly
uniform mat4 uCam;
uniform float uTime, uDots, uWave, uMuch;
uniform vec2 uFrom;
out vec3 vColor;
flat out float vWhat;
void main() {
  vec3 at = aSpot.xyz;
  float size = aSpot.w, a = 1., t = uTime, r = fract(aSpot.w * 91.7);
  if (aTint.w > 1.5 && aTint.w < 2.5) {
    at.y = fract(at.y / 46. + t * (.02 + r * .035)) * 46.;
    at.x += sin(t * 1.5 + r * 30.) * .8;
    a = smoothstep(0., 3., at.y) * smoothstep(46., 34., at.y);
  } else if (aTint.w > 2.5) {
    at += vec3(sin(t * .5 + r * 40.), sin(t * .8 + r * 70.) * .6, cos(t * .4 + r * 50.)) * 3.;
    a = pow(.5 + .5 * sin(t * (1. + r) + r * 50.), 2.);
  } else if (aTint.w > .5) {
    at.y = mod(at.y + t * (.3 + r), 34.);
    a = .4 + .6 * sin(t * (1. + r * 2.) + r * 60.);
  }
  a *= uMuch * smoothstep(0., 9., uWave - distance(at.xz, uFrom));
  gl_Position = uCam * vec4(at, 1);
  gl_PointSize = min(420., uDots * size / gl_Position.w);
  gl_Position.z -= (aTint.w < .5 ? .9 : 0.) * gl_Position.w * .004;
  vColor = aTint.rgb * max(0., a);
  vWhat = aTint.w;
}`;
export const HALO_FS = `${HEAD}
in vec3 vColor;
flat in float vWhat;
out vec4 color;
void main() {
  float d = length(gl_PointCoord * 2. - 1.);
  if (d > 1.) discard;
  float f = 1. - d;
  if (vWhat > 1.5 && vWhat < 2.5) {
    float ring = smoothstep(.55, .92, d) * smoothstep(1., .94, d) + .7 * smoothstep(.26, .1, length(gl_PointCoord * 2. - vec2(.62, .6)));
    color = vec4(vColor * ring, 0);
  } else color = vec4(vColor * (vWhat < .5 ? f * f * .5 : f * f), 0);
}`;

/** Floating letters, like the labels over things in a Roblox game. They always face the camera. */
export const TEXT_VS = `${HEAD}
in vec2 aCorner;
in vec4 iPlace;  // place, height
in vec4 iPiece;  // part of the picture: x, y, w, h
uniform mat4 uCam;
uniform vec3 uRight, uUp;
uniform float uWave, uBig;
uniform vec2 uFrom;
out vec2 vUv;
void main() {
  float t = clamp((uWave - distance(iPlace.xz, uFrom) - 8.) / 16., 0., 1.);
  float g = 1. - exp(-6. * t) * cos(t * 11.) * (1. - t);
  if (t <= 0.) g = 0.;
  vec2 c = aCorner * vec2(iPiece.z / iPiece.w, 1.) * iPlace.w * .5 * g * uBig;
  gl_Position = uCam * vec4(iPlace.xyz + uRight * c.x + uUp * c.y, 1);
  gl_Position.z -= .012 * gl_Position.w;
  vUv = (iPiece.xy + (aCorner * vec2(.5, -.5) + .5) * iPiece.zw);
}`;
export const TEXT_FS = `${HEAD}
uniform sampler2D uText;
in vec2 vUv;
out vec4 color;
void main() { color = texture(uText, vUv); if (color.a < .02) discard; }`;
