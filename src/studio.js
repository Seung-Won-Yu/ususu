// 쏟아지는 장면을 입체로 그린다. 라이브러리 없이 WebGL2만 쓴다.
// 위치는 pour.js가 평면에서 계산한 것을 그대로 받고, 여기서는 두께, 재질, 빛, 그림자만 더한다.
// 화면의 점(px)과 z=0 평면이 정확히 겹치는 원근을 써서, 위에 놓인 SVG의 누르는 자리와 그림이 어긋나지 않는다.
import { ITEMS } from "./rules.js";
import { SHAPE } from "./glyphs.js";
import { slot } from "./pour.js";
import { THING, drawRelief, drawThings } from "./things.js";

const MAX = 12; // 그림자를 드리우는 물건의 최대 개수: 조각 여덟, 옛 폰, 새 폰(폴더폰은 둘)
const VERT = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 bPos; layout(location=3) in vec3 bNor;
uniform mat4 uModel; uniform vec3 uEye, uBend; uniform vec4 uView; uniform float uThick, uFlip, uFloor, uForm;
out vec3 vP, vN, vL, vM; out vec2 vT; flat out vec3 vX, vY;
void main() {
  float arc = dot(bPos.xy, uBend.xy); vec3 bent = vec3(bPos.xy, bPos.z + uBend.z * arc * arc), bn = bNor - vec3(uBend.xy * 2. * uBend.z * arc * bNor.z, 0.); // 종이와 인화지는 한쪽으로 조금 휜다
  vec3 p = mix(vec3(aPos.xy, aPos.z * uThick), bent, uForm), n = normalize(mix(vec3(aNor.xy, aNor.z / uThick), bn, uForm)); vT = bPos.xy; vX = normalize(mat3(uModel) * vec3(1, 0, 0)); vY = normalize(mat3(uModel) * vec3(0, 1, 0));
  vec4 w = uModel * vec4(p, 1.); vP = w.xyz; vN = mat3(uModel) * n; vL = mix(aNor, bNor, uForm); vM = aPos; if (uFlip > 0.) w.y = 2. * uFloor - w.y;
  float s = (uEye.z - w.z) / uEye.z; vec2 at = uEye.xy * s + (w.xy - uEye.xy) + uView.xy * s;
  float n0 = 60., f = uEye.z * 2.2, d = uEye.z - w.z;
  gl_Position = vec4(at.x * 2. / uView.z - s, s - at.y * 2. / uView.w, ((f + n0) / (f - n0) * d - 2. * f * n0 / (f - n0)) / uEye.z, s);
}`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec3 vP, vN, vL, vM; in vec2 vT; flat in vec3 vX, vY; out vec4 color;
uniform vec3 uEye, uLight, uWall, uBase, uInk, uKey, uAmb; uniform vec4 uCell, uCell2, uSize, uPool; uniform vec2 uSpin, uSlab; uniform float uForm, uFloor, uUnit, uGlow, uDim, uClear, uFlip, uGloss, uFill; uniform vec4 uLamp, uMat; uniform int uKind, uSelf, uCount; uniform sampler2D uTex, uArt, uRelief;
uniform vec3 uAt[${MAX}]; uniform vec4 uBox[${MAX}]; uniform mat3 uAxis[${MAX}];

// 물건들까지의 거리. 모서리가 둥근 상자의 합이다.
float dist(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < uCount; i++) { if (i == uSelf) continue;
    vec3 e = abs((p - uAt[i]) * uAxis[i]) - uBox[i].xyz + uBox[i].w; d = min(d, length(max(e, 0.)) + min(max(e.x, max(e.y, e.z)), 0.) - uBox[i].w); }
  return d;
}
// 넓은 조명이 만드는 부드러운 그림자. 물건에서 멀수록 번진다.
float shadow(vec3 p) {
  float t = max(2., (uSlab.x - p.z) / uLight.z), end = (uSlab.y - p.z) / uLight.z, r = 1.;
  for (int i = 0; i < 32; i++) { if (t > end || r < -.98) break; float h = dist(p + uLight * t); r = min(r, 3.4 * h / t); t += max(clamp(abs(h) * .85, 3., 60.), h * .5); } // 빈 곳은 크게 건너뛴다
  r = max(r, -1.); return .25 * (1. + r) * (1. + r) * (2. - r);
}
// 가까운 물건이 가리는 간접광
float open(vec3 p, vec3 n) {
  float a = 0., w = .55;
  for (int i = 1; i <= 4; i++) { float d = uUnit * .11 * float(i * i); a += w * max(0., d - dist(p + n * d)) / d; w *= .62; }
  return clamp(1. - a * .82, 0., 1.);
}
float panel(vec3 d, vec3 at, vec2 half_, float blur) {
  float k = dot(d, at); if (k <= 0.) return 0.; vec3 u = normalize(cross(vec3(0, 1, 0), at)), v = cross(at, u);
  vec2 q = abs(vec2(dot(d, u), dot(d, v)) / k); return smoothstep(half_.x + blur, half_.x - blur, q.x) * smoothstep(half_.y + blur, half_.y - blur, q.y);
}
// 물건에 비치는 스튜디오: 왼쪽 위 큰 조명, 오른쪽의 좁은 조명, 머리 위 띠
vec3 room(vec3 d, float blur) {
  vec3 c = mix(uWall * .5, uWall * 1.15 + .03, smoothstep(-.5, .9, -d.y)) * uAmb;
  c += uKey * (3.4 * panel(d, normalize(vec3(-.62, -.62, .5)), vec2(.52, .42), blur) + 1.5 * panel(d, normalize(vec3(.94, -.2, .28)), vec2(.13, .8), blur) + 1.1 * panel(d, normalize(vec3(.1, -.97, .2)), vec2(.9, .2), blur));
  return c;
}
float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  vec3 eye = uEye; if (uFlip > 0.) { if (uKind == 0 && vP.y > uFloor - 2.) discard; eye.y = 2. * uFloor - eye.y; }
  vec3 n = normalize(vN), v = normalize(eye - vP), c; vec2 q = (vP.xy - uPool.xy) / uPool.zw; float spot = exp(-dot(q, q)), alpha = 1.;
  if (uKind == 0) { // 이음매 없는 배경지
    float s = shadow(vP), a = open(vP, n), lit = .49 * mix(.25, 1., a) + .51 * s; c = uWall * (uAmb * .5 * mix(.25, 1., a) + uKey * .52 * s * spot);
    vec3 to = vec3(uLamp.xy, uLamp.z) - vP; float far = length(to); c += uWall * vec3(.5, .85, .72) * uLamp.w * max(0., dot(n, to / far) * .6 + .2) / (1. + far * far / (uUnit * uUnit * 3.)) * a; // 켜진 화면이 바닥에 흘리는 빛
    float flat_ = step(.99, -n.y) * smoothstep(-uUnit * .8, uUnit * .7, vP.z) * (1. - smoothstep(uUnit * .8, uUnit * 2.3, vP.z)); alpha = 1. - uGloss * flat_ * (.25 + .75 * pow(1. - max(dot(n, v), 0.), 2.));
    if (uClear > 0.) { color = vec4(uInk * .25 * (1. - lit), (1. - lit) * uClear); return; } // 투명한 그림에는 그림자만 남긴다
  } else {
    float ndl = max(dot(n, uLight), 0.), up = -n.y * .5 + .5, a = open(vP + n * 1.5, n), s = (ndl > 0. ? shadow(vP + n * 2.) : 0.) * mix(.25, 1., spot);
    a *= mix(.55, 1., smoothstep(0., uUnit * .5, uFloor - vP.y + max(0., n.z) * uUnit * .1));
    vec3 amb = mix(uWall * .75 + .1, vec3(.78, .8, .82), up) * uAmb * mix(.3, 1., a), r = reflect(-v, n); float f = pow(1. - max(dot(n, v), 0.), 5.);
    if (uKind == 1) { // 조각. 폰 안에서는 살짝 부푼 새틴 플라스틱이고, 밖에서는 저마다의 재질(uMat)이다.
      vec2 uv = vM.xy / uSize.xy; float top = step(.5, vL.z); vec2 g = vec2(uSpin.x * uv.x + uSpin.y * uv.y, uSpin.x * uv.y - uSpin.y * uv.x) + .5;
      float key = top * texture(uTex, (uCell.xy + g) * uCell.zw).r * step(0., g.x) * step(g.x, 1.) * step(0., g.y) * step(g.y, 1.);
      vec2 o = vec2(uSpin.x * vT.x + uSpin.y * vT.y, uSpin.x * vT.y - uSpin.y * vT.x) / uSize.zw + .5, at = (uCell2.xy + clamp(o, .004, .996)) * uCell2.zw, px = uCell2.zw / 420.;
      float side = step(.5, uForm); // 앞면은 뒤집히며 옆으로 선 순간에 바뀐다
      vec3 art = top * side * texture(uArt, at).rgb, cut = top * side * texture(uRelief, at).rgb; float foil = cut.g, rib = uMat.z * side;
      vec2 h = top * side * vec2(texture(uRelief, at + vec2(px.x, 0)).r - texture(uRelief, at - vec2(px.x, 0)).r, texture(uRelief, at + vec2(0, px.y)).r - texture(uRelief, at - vec2(0, px.y)).r);
      if (rib > 0.) { vec2 w = vT / uUnit * vec2(70., 105.); h += rib * .05 * (vec2(grain(w), grain(w + 37.)) - .5); } // 종이 결
      h = vec2(uSpin.x * h.x - uSpin.y * h.y, uSpin.y * h.x + uSpin.x * h.y); vec3 m = normalize(n - (vX * h.x + vY * h.y) * .55), dome = normalize(m + (vX * uv.x + vY * uv.y) * mix(.5, .07, uForm));
      vec3 b = mix(mix(mix(uBase, mix(uBase, vec3(1., .97, .9), .8), art.g), uBase * uBase * vec3(.62, .5, .5), art.b), uInk, max(key * (1. - side), art.r));
      b = mix(b, mix(uBase, vec3(1., .97, .9), .7), uForm * (1. - top) * step(uMat.x, .45) * smoothstep(.75, .2, abs(vL.z)) * step(abs(uMat.w - .001), .5) * (uMat.w > 0. ? 1. : 0.)); // 카드와 사진의 흰 옆면
      float lift = mix(1., mix(1.04, .72, step(1.01, uFill)), uForm), sheen = mix(.3, uMat.x, uForm), force = mix(1., uMat.y, uForm); vec3 fill = mix(amb, vec3(.9, .82, .7) * uAmb.g * mix(.35, 1., a), step(1.01, uFill)) * .78 * uFill;
      vec3 bounce = room(reflect(-v, mix(dome, m, foil)), mix(sheen, .12, foil)), f0 = mix(vec3(.045), b * .85 + .1, foil);
      c = b * (1. - .75 * foil) * lift * (fill + uKey * 1.02 * max(dot(dome, uLight), 0.) * s) + bounce * force * (f0 + (1. - f0) * .5 * f) * mix(mix(.5, 1., s), mix(.35, 1., s), uForm) * a + uBase * uGlow;
    } else if (uKind == 2) { // 휴대폰: 앞은 유리, 옆은 금속
      float glass = smoothstep(.93, .985, vL.z); vec2 uv = vM.xy / uSize.xy + .5; float dusk = ndl > 0. ? s / mix(.25, 1., spot) : 1.; vec3 scr = pow(texture(uTex, uv).rgb, vec3(2.2)) * uDim * mix(.55, 1., a) * mix(mix(.2, .72, uGlow), 1., dusk); // 꺼져 가는 옛 폰에는 그림자가 짙게 진다
      vec3 pane = scr + room(normalize(r + vec3((uv - .5) * vec2(.5, .3), 0.)), .3) * (.022 + .6 * f) * mix(.4, 1., s), metal = uBase * (amb * .35 + .3 * uKey * ndl * s) + room(r, .16) * uBase * 1.25 * mix(.35, 1., a);
      c = mix(metal, pane, glass);
    } else { // 단추
      vec2 uv = vM.xy / uSize.xy + .5; float ink = vL.z > .5 ? texture(uTex, (uCell.xy + uv) * uCell.zw).r : 0.;
      c = mix(uBase, vec3(.86, .9, .88), ink) * (amb * .8 + uKey * ndl * s) + room(r, .4) * (.018 + .12 * f) * a;
    }
  }
  if (uFlip > 0. && uKind > 0) c = mix(c, uWall * uAmb * .4, smoothstep(0., uUnit * 1.9, uFloor - vP.y)); // 바닥에서 멀수록 흐려진다
  float m = max(c.r, max(c.g, c.b)); if (m > .82) c *= (.82 + .18 * (1. - exp((.82 - m) / .18))) / m; // 밝은 곳만 누르고 색은 지킨다
  color = vec4(pow(c, vec3(1. / 2.2)) + (noise(gl_FragCoord.xy) - .5) / 255., alpha);
}`;

// 행렬은 4×4, 세로줄 먼저
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const grow = (k) => new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]);
const spin = (a, i, j) => { const o = grow(1), c = Math.cos(a), s = Math.sin(a); o[i * 5] = c; o[j * 5] = c; o[i * 4 + j] = s; o[j * 4 + i] = -s; return o; };
const rx = (a) => spin(a, 1, 2), ry = (a) => spin(a, 2, 0), rz = (a) => spin(a, 0, 1), chain = (...m) => m.reduce(mul);
const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));

// 모서리를 둥글린 판. 둘레를 따라 옆면과 모깎기를 두르고 앞뒤를 막는다.
function slab(w, h, d, r, b, seg = 12, cut = 6, tail = 0) {
  const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([x, y], q) => Array.from({ length: seg + 1 }, (_, i) => { const a = ((q + i / seg) * Math.PI) / 2; return [x * (w / 2 - r), y * (h / 2 - r), Math.cos(a), Math.sin(a), 1]; }));
  if (tail) ring.splice(3 * (seg + 1), seg + 1, ...horn(w / 2, -h / 2, r, tail, seg + 1)); // 말풍선의 꼬리
  const half = Array.from({ length: cut + 1 }, (_, j) => { const a = ((j / cut) * Math.PI) / 2; return [b * (1 - Math.cos(a)), d / 2 - b + b * Math.sin(a), Math.cos(a), Math.sin(a)]; });
  const rows = [...half.map(([i, z, n, m]) => [i, -z, n, -m]).reverse(), ...half], v = [], idx = [], N = ring.length;
  for (const [inset, z, n, m] of rows) for (const [x, y, c, s, k] of ring) v.push(x + c * (r - inset * k), y + s * (r - inset * k), z, c * n, s * n, m);
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * N + i, e = k * N + ((i + 1) % N); idx.push(a, e, a + N, e, e + N, a + N); }
  // 앞뒤를 고리로 나눠 두면 꼭짓점 셰이더에서 휠 수 있다.
  for (const [z, m, at] of [[-d / 2, -1, 0], [d / 2, 1, (rows.length - 1) * N]]) { let from = at; for (let k = 1; k < 8; k++) { const o = v.length / 6; for (const [x, y, c, s, thin] of ring) v.push((x + c * (r - b * thin)) * (1 - k / 8), (y + s * (r - b * thin)) * (1 - k / 8), z, 0, 0, m); for (let i = 0; i < N; i++) { const e = (i + 1) % N; idx.push(from + i, from + e, o + i, from + e, o + e, o + i); } from = o; }
    const o = v.length / 6; v.push(0, 0, z, 0, 0, m); for (let i = 0; i < N; i++) idx.push(o, from + i, from + ((i + 1) % N)); }
  return { v, idx };
}
// 오른쪽 위 모서리를 옆으로 뽑은 꼬리. 윗변은 곧게 두고 끝을 둥글게 말아 오른변으로 돌아온다. 가늘어지는 만큼 모깎기도 줄인다(다섯째 값).
function horn(x, y, r, long, n) {
  const e = long * 0.26, cx = x + long - e, last = 1.05, end = [cx + e * Math.cos(last), y + e + e * Math.sin(last)], B = [x, y + r * 1.05], via = [x, y + r * 0.42], out = [], slim = 0.28, put = (px, py, c, s, thin) => out.push([px - c * r, py - s * r, c, s, thin]);
  for (let i = 0; i < 4; i++) { const t = i / 4, from = x - r * 0.7; put(from + (cx - from) * t, y, 0, -1, 1 + (slim - 1) * t); }
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + ((last + Math.PI / 2) * i) / 4; put(cx + e * Math.cos(a), y + e + e * Math.sin(a), Math.cos(a), Math.sin(a), slim); }
  for (let i = 1; out.length < n; i++) { const t = i / (n - 9), [px, py] = [0, 1].map((k) => (1 - t) ** 2 * end[k] + 2 * t * (1 - t) * via[k] + t * t * B[k]), [dx, dy] = [0, 1].map((k) => (1 - t) * (via[k] - end[k]) + t * (B[k] - via[k])), l = Math.hypot(dx, dy); put(px, py, dy / l, -dx / l, slim + (1 - slim) * t); }
  return out;
}
// 벽에서 바닥으로 휘어 내려오는 배경지
function sweep(floor, back, front, curve) {
  const line = [[-6000, -back, 0, 1], ...Array.from({ length: 25 }, (_, i) => { const a = ((i / 24) * Math.PI) / 2; return [floor - curve + curve * Math.sin(a), -back + curve * (1 - Math.cos(a)), -Math.sin(a), Math.cos(a)]; }), [floor, front, -1, 0]], v = [], idx = [];
  line.forEach(([y, z, ny, nz], i) => { v.push(-6000, y, z, 0, ny, nz, 9000, y, z, 0, ny, nz); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  return { v, idx };
}

const FONT = '"Asta Sans", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext("2d")]; };
const mark = (g, id, x, y, size) => { g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24); g.fill(new Path2D(SHAPE[id]), "evenodd"); g.restore(); };
const pad = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

function faces(named = true) { // 조각 여덟 개의 앞면
  const s = 320, [c, g] = sheet(s * 4, s * 2); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `700 ${s * 0.205}px ${FONT}`; g.letterSpacing = `${-s * 0.006}px`;
  ITEMS.forEach((it, i) => { const x = (i % 4) * s + s / 2, y = (i >> 2) * s; mark(g, it.id, x, y + s * (named ? 0.385 : 0.5), s * (named ? 0.43 : 0.6)); if (named) g.fillText(it.short ?? it.label, x, y + s * 0.835); }); return c;
}
const prints = (draw) => { const s = 512, [c, g] = sheet(s * 4, s * 2); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); draw(g, s, FONT); return c; };
function status(g, w, y, size, k) { // 시계, 전파, 배터리
  g.fillStyle = "#e9efec"; g.font = `600 ${size}px ${FONT}`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("11:47", w * 0.105, y); g.textBaseline = "alphabetic";
  const x = w * 0.895, h = size * 0.62; pad(g, x - h * 1.9, y - h / 2, h * 1.8, h, h * 0.28); for (let i = 0; i < 4; i++) pad(g, x - h * (4.1 - i * 0.48), y + h / 2 - h * (0.4 + i * 0.2), h * 0.32, h * (0.4 + i * 0.2), k);
}
// 바탕화면. 언덕 세 겹 위로 하늘빛이 번진다. paper는 위 하늘, 아래 하늘, 먼 언덕, 가까운 언덕이다.
function paperOn(g, x, y, w, h, r, [top, low, far, near]) {
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); const sky = g.createLinearGradient(0, y, 0, y + h * 0.8); sky.addColorStop(0, top); sky.addColorStop(1, low); g.fillStyle = sky; g.fillRect(x, y, w, h);
  for (const [at, c, lift, a] of [[0.6, far, 0.14, 0.55], [0.72, far, -0.12, 1], [0.86, near, 0.12, 1]]) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(x, y + h * (at + lift * 0.6)); g.bezierCurveTo(x + w * 0.3, y + h * (at - lift), x + w * 0.6, y + h * (at + lift), x + w, y + h * (at - lift * 0.4)); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill(); }
  g.restore();
}
// 앱이 빠져나간 자리. 움푹 파인 구멍에 있던 것의 윤곽만 남는다.
function hole(g, id, x, y, s, named = true) {
  g.save(); g.beginPath(); g.roundRect(x, y, s, s, s * 0.27); g.clip(); g.fillStyle = "rgb(3 9 7 / 0.42)"; g.fillRect(x, y, s, s); g.shadowColor = "rgb(0 0 0 / 0.75)"; g.shadowBlur = s * 0.5; g.shadowOffsetY = s * 0.16; g.lineWidth = s * 0.1; g.strokeStyle = "#000"; g.beginPath(); g.roundRect(x - s * 0.07, y - s * 0.07, s * 1.14, s * 1.14, s * 0.32); g.stroke(); g.restore();
  g.strokeStyle = "rgb(255 255 255 / 0.13)"; g.lineWidth = s * 0.012; g.beginPath(); g.roundRect(x, y, s, s, s * 0.27); g.stroke(); const it = ITEMS.find((i) => i.id === id); if (!named) return; g.fillStyle = "rgb(255 255 255 / 0.3)"; mark(g, id, x + s / 2, y + s * 0.4, s * 0.38); g.font = `600 ${s * 0.18}px ${FONT}`; g.textAlign = "center"; g.letterSpacing = `${-s * 0.008}px`; g.fillText(it.short ?? it.label, x + s / 2, y + s * 0.82);
}
function screen({ t, g: gap, b, head, w, h }, kind, paper) { // 막대형 휴대폰의 화면
  const k = 3, [c, g] = sheet(w * k, h * k); g.scale(k, k); g.fillStyle = "#030504"; g.fillRect(0, 0, w, h);
  const e = t * 0.055, round = t * (kind === "iphone" ? 0.36 : 0.27), bare = paper.length < 4; // 옛 폰은 거꾸로 들리므로 언덕과 이름을 그리지 않는다
  if (bare) { const sky = g.createLinearGradient(0, 0, w * 0.6, h); paper.forEach((c, i) => sky.addColorStop(i / (paper.length - 1), c)); g.fillStyle = sky; pad(g, e, e, w - e * 2, h - e * 2, round); } else paperOn(g, e, e, w - e * 2, h - e * 2, round, paper);
  status(g, w, b * 0.7 + head * 0.55, t * 0.15, 0.5); g.fillStyle = "#020303";
  if (kind === "iphone") pad(g, w / 2 - t * 0.3, b * 0.7 + head * 0.55 - t * 0.085, t * 0.6, t * 0.17, t * 0.085); else { g.beginPath(); g.arc(w / 2, b * 0.7 + head * 0.55, t * 0.062, 0, 7); g.fill(); }
  ITEMS.forEach((it, i) => hole(g, it.id, w / 2 + (i % 2 ? gap / 2 : -gap / 2 - t) + t * 0.03, b + head + gap + (i >> 1) * (t + gap) + t * 0.03, t * 0.94, !bare)); return c;
}
function lid({ t, b, now }, paper) { // 폴더폰 위쪽 화면
  const w = now.w, h = now.h / 2, k = 3, s = (w - b * 2) / 3.36, step = s * 1.09, [c, g] = sheet(w * k, h * k); g.scale(k, k); g.fillStyle = "#050706"; g.fillRect(0, 0, w, h);
  paperOn(g, b * 0.62, b * 0.62, w - b * 1.24, h - b * 1.5, t * 0.07, paper); status(g, w, b * 0.62 + s * 0.1, t * 0.095, 0.4);
  ITEMS.forEach((it, i) => hole(g, it.id, w / 2 + ((i % 3) - 1) * step - s * 0.47, b + s * 0.62 + ((i / 3) | 0) * step - s * 0.47, s * 0.94)); return c;
}
const KEYS = [["메뉴"], ["확인"], ["취소"], ["통화"], [""], ["종료"], ["1", "ㅣ"], ["2", "ㆍ"], ["3", "ㅡ"], ["4", "ㄱㅋ"], ["5", "ㄴㄹ"], ["6", "ㄷㅌ"], ["7", "ㅂㅍ"], ["8", "ㅅㅎ"], ["9", "ㅈㅊ"], ["✱"], ["0", "ㅇㅁ"], ["#"]];
function legends() { // 폴더폰 글쇠의 글자
  const w = 200, h = 100, [c, g] = sheet(w * 3, h * 6); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.textAlign = "center";
  KEYS.forEach(([a, z], i) => { const x = (i % 3) * w + w / 2, y = ((i / 3) | 0) * h + h * 0.54; if (i === 1) { g.save(); g.translate(x, y - h * 0.04); g.scale(2, 1); g.font = `600 24px ${FONT}`; g.fillText(a, 0, 1); for (let q = 0; q < 4; q++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-6, 34); g.lineTo(6, 34); g.lineTo(0, 41); g.fill(); } g.restore(); return; } if (i < 6) { g.font = `600 38px ${FONT}`; g.fillText(a, x, y); return; } g.font = `600 66px ${FONT}`; g.fillText(a, z ? x - 34 : x, y); if (z) { g.globalAlpha = 0.62; g.font = `500 38px ${FONT}`; g.fillText(z, x + 34, y + 4); g.globalAlpha = 1; } }); return c;
}

// 낮은 글 옆에 놓는 그림에, 밤은 첫 화면에 쓴다. pool은 불빛이 닿는 넓이, lamp는 켜진 화면의 밝기다.
export const DAY = { wall: "#e2eae2", key: [1, 0.985, 0.95], amb: [1, 1, 1], pool: [1.5, 1.3], gloss: 0.3, lamp: 0 };
export const NIGHT = { wall: "#6fa08c", key: [1.75, 1.6, 1.32], amb: [0.13, 0.2, 0.2], fill: 3, pool: [0.5, 0.8], gloss: 0.42, lamp: 0.45 };
export const LOOK = { old: ["#3d5850", "#5d7d72", "#33493f"], now: ["#123c34", "#5fa088", "#2c6b58", "#0f3a30"], kept: "#ffffff", gone: "#ffbe0a", ink: "#14201b", shell: "#8f9a95", shellOld: "#a39a8b", key: "#262b29" };

// 폰을 튼 각(라디안). lid와 pad는 폴더폰의 위쪽과 아래쪽이다.
const OLD = { x: -0.1, y: 0.2 }, NOW = { y: -0.24, lid: -0.17, pad: 0.16 };

export class Studio {
  constructor(canvas, { alpha = false } = {}) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha, preserveDrawingBuffer: alpha, powerPreference: "high-performance" }); this.ok = !!gl; if (!gl) return;
    Object.assign(this, { gl, canvas, at: {}, mesh: {}, tex: {}, sharp: 1, look: { x: 0, y: 0 } });
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { this.ok = false; this.why = gl.getProgramInfoLog(prog) || gl.getAttachedShaders(prog).map((s) => gl.getShaderInfoLog(s)).join("\n"); return; }
    gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); this.prog = prog; gl.uniform1i(gl.getUniformLocation(prog, "uArt"), 1); gl.uniform1i(gl.getUniformLocation(prog, "uRelief"), 2);
  }
  u(name) { return (this.at[name] ??= this.gl.getUniformLocation(this.prog, name)); }
  put(name, { v, idx }, other) { // other는 꼭짓점 수가 같은 두 번째 모양이다
    const { gl } = this, m = (this.mesh[name] ??= { vao: gl.createVertexArray(), a: gl.createBuffer(), b: gl.createBuffer(), c: other && gl.createBuffer() }); m.n = idx.length; gl.bindVertexArray(m.vao);
    if (other) { gl.bindBuffer(gl.ARRAY_BUFFER, m.c); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(other.v), gl.STATIC_DRAW); for (const i of [2, 3]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, (i - 2) * 12); } }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.a); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
  }
  paint(name, source) {
    const { gl } = this; gl.bindTexture(gl.TEXTURE_2D, (this.tex[name] ??= gl.createTexture())); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D);
    const wide = gl.getExtension("EXT_texture_filter_anisotropic"); if (wide) gl.texParameteri(gl.TEXTURE_2D, wide.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  }
  // 무대(p)와 두 폰에 맞춰 모양과 화면을 새로 만든다. view는 캔버스 안에서 무대가 놓인 자리다.
  load(p, from, phone, view) {
    const { t, now, old } = p; Object.assign(this, { p, from, phone, view, deep: t * 0.36, body: t * 0.26 }); this.glass = -this.deep / 2;
    this.shapes(t, 0.97, 0.29, 0.12); this.put("old", slab(old.full.w, old.full.h, this.body, p.u * (from.id === "iphone" ? 0.42 : 0.33), t * 0.06, 16)); this.put("btn", slab(t * 0.09, t * 0.52, t * 0.09, t * 0.03, t * 0.02, 4, 3));
    if (now.flip) { this.put("half", slab(now.w, now.h / 2 - 2, this.body, t * 0.2, t * 0.06)); const w = (now.w - t * 0.3) / 3, h = (now.h / 2 - t * 0.34) / 6; this.key = { w, h }; this.put("key", slab(w * 0.9, h * 0.82, t * 0.09, h * 0.26, t * 0.03, 6, 3)); this.put("round", slab(w * 0.94, h * 1.78, t * 0.1, Math.min(w * 0.47, h * 0.89), t * 0.03, 10, 3)); this.put("hinge", slab(now.w * 0.66, t * 0.17, t * 0.2, t * 0.08, t * 0.07, 6, 5)); }
    else this.put("now", slab(now.w, now.h, this.body, t * (phone.kind === "iphone" ? 0.42 : 0.33), t * 0.05, 16));
    this.put("wall", sweep(p.floor ?? p.H, t * 3.4, t * 9, t * 2.6)); this.stand(); this.draws();
    document.fonts?.load(`700 40px ${FONT}`, "카톡 대화").then(() => document.fonts.load(`600 40px ${FONT}`, "1ㄱ")).then(() => { this.draws(); this.again?.(); });
  }
  // 조각은 저마다 두 모양을 갖는다: 폰 안에서는 앱 단추, 밖에서는 물건
  shapes(t, k, r, b) { const icon = slab(t * k, t * k, this.deep, t * r, t * b, 14, 8); for (const { id } of ITEMS) { const o = THING[id]; this.put(id, icon, slab(o.w * t, o.h * t, o.d * t, o.r * t, o.b * t, 14, 8, (o.tail ?? 0) * t)); } }
  draws() {
    this.printed();
    const { p, from, phone } = this, [c, g] = sheet(4, 4); g.fillStyle = "#141816"; g.fillRect(0, 0, 4, 4); this.paint("plate", c); this.paint("faces", faces()); this.paint("old", screen({ ...p.old, ...p.old.full, t: p.u }, from.id, LOOK.old));
    if (p.now.flip) { this.paint("now", lid(p, LOOK.now)); this.paint("keys", legends()); } else this.paint("now", screen({ ...p, ...p.now }, phone.kind, LOOK.now));
  }
  printed() { this.paint("things", prints(drawThings)); this.paint("relief", prints(drawRelief)); }
  fit({ W, H }) { const { canvas } = this, k = Math.min(devicePixelRatio || 1, 2) * this.sharp, w = Math.round(W * k), h = Math.round(H * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } this.gl.viewport(0, 0, w, h); }

  // 두 폰은 조금 뒤로 물리고 살짝 틀어 두께가 보이게 세운다. 폴더폰은 펼친 각을 위아래에 따로 준다.
  stand() {
    const { old, now, t, shift } = this.p, back = -t * 0.24, hinge = this.glass - this.body / 2; this.oldAt = chain(move(old.x, old.y, back), ry(OLD.y), rx(OLD.x)); this.nowAt = chain(move(now.x, now.y, back), ry(NOW.y), rx(now.flip ? NOW.lid : 0));
    this.shell = (angle, low = 0) => chain(move(old.x, old.y + low * this.p.drop, back - low * t * 1.25), ry(OLD.y), rx(OLD.x), rz(angle), move(0, -shift, hinge)); this.front = now.flip ? [chain(this.nowAt, move(0, -now.h / 4, hinge)), chain(move(now.x, now.y, back), ry(NOW.y), rx(NOW.pad), move(0, now.h / 4, hinge))] : [chain(this.nowAt, move(0, 0, hinge))];
  }
  // 조각이 놓인 행렬. 옛 폰에 붙은 만큼(hold), 새 폰에 꽂힌 만큼(seat) 그 폰의 기울기를 따르고, 옮겨 가는 동안에는 앞으로 뜬다(air).
  place(b) {
    const { p: { old, now, t }, deep } = this, { hold = 0, seat = 0, lift = 0, air = 0, k = 1 } = b, thick = 1 - 0.6 * seat, at = [b.x, b.y, 0], rel = (m, c, z) => [0, 1, 2].map((i) => m[i] * (b.x - c.x) + m[4 + i] * (b.y - c.y) + m[8 + i] * z + m[12 + i]);
    const o = rel(this.oldAt, old, 0), n = rel(this.nowAt, now, (deep / 2) * (thick * k - 1)), pos = at.map((v, i) => v + hold * (o[i] - v) + seat * (n[i] - v)); pos[2] += (lift * 0.2 + air * 0.55) * t;
    const free = (1 - hold) * (1 - seat), q = b.form ?? 0, over = Math.PI * (q < 0.5 ? q : q - 1), j = ITEMS.findIndex((x) => x.id === b.item.id);
    return chain(move(...pos), ry(OLD.y * hold + NOW.y * seat + free * [0.3, -0.12, 0.2, 0.16, 0.3, 0.26, -0.12, 0.34][j]), rx(OLD.x * hold + (now.flip ? NOW.lid : 0) * seat + free * ([-0.1, -0.16, -0.1, -0.06, -0.2, -0.12, -0.16, -0.14][j] + (b.tip?.[0] ?? 0))), ry(free * (b.tip?.[1] ?? 0)), rz(b.a), ry(over), grow(k + (1 - k) * (b.form ?? 0)));
  }
  // 카메라, 조명, 그림자를 드리우는 상자(놓인 행렬과 반쪽 크기)를 정하고 화면을 비운다.
  begin({ eye, view, unit, floor, pool, slab: [near, far], boxes, clear = 0, mood = DAY }) {
    const { gl } = this, set = (n, ...v) => this.set(n, ...v), L = [-0.5, -0.66, 0.62], n = Math.hypot(...L); this.fit(view);
    set("uEye", ...eye); set("uView", view.x, view.y, view.W, view.H); set("uLight", ...L.map((x) => x / n)); set("uWall", ...lin(mood.wall)); set("uKey", ...mood.key); set("uAmb", ...mood.amb); set("uFill", mood.fill ?? 1); set("uGloss", 0); set("uFlip", 0); set("uLamp", 0, 0, 0, 0); set("uInk", ...lin(LOOK.ink)); set("uPool", ...pool); set("uFloor", floor); set("uUnit", unit); set("uSlab", near, far);
    gl.uniform1i(this.u("uCount"), boxes.length); this.set("uClear", clear); if (boxes.length) { gl.uniform3fv(this.u("uAt"), boxes.flatMap(([m]) => [...m.slice(12, 15)])); gl.uniform4fv(this.u("uBox"), boxes.flatMap(([, ...h]) => [...h, Math.min(h[2], unit * 0.14)])); gl.uniformMatrix3fv(this.u("uAxis"), false, boxes.flatMap(([m]) => [0, 4, 8].flatMap((i) => { const v = [...m.slice(i, i + 3)], n = Math.hypot(...v); return v.map((x) => x / n); }))); }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  set(name, ...v) { this.gl[`uniform${v.length}f`](this.u(name), ...v); }
  show(mesh, model, { kind, self = -1, rgb = [0, 0, 0], tex = "faces", size = [1, 1], big = [1, 1], cell2 = [0, 0, 1, 1], form = 0, cell = [0, 0, 1, 1], turn = 0, thick = 1, glow = 0, dim = 1 }) {
    const { gl } = this; gl.uniformMatrix4fv(this.u("uModel"), false, model); gl.uniform1i(this.u("uKind"), kind); gl.uniform1i(this.u("uSelf"), self);
    this.set("uBase", ...rgb); this.set("uSize", ...size, ...big); this.set("uCell", ...cell); this.set("uCell2", ...cell2); this.set("uForm", form); this.set("uSpin", Math.cos(turn), Math.sin(turn)); this.set("uThick", thick); this.set("uGlow", glow); this.set("uDim", dim);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[tex]); gl.bindVertexArray(this.mesh[mesh].vao); gl.drawElements(gl.TRIANGLES, this.mesh[mesh].n, gl.UNSIGNED_SHORT, 0);
  }
  draw({ tiles, angle, low = 0 }) {
    const { p, body, deep, view, front } = this, { t, old, now, W, H } = p, wide = Math.max(W, H), T = tiles.length, at = tiles.map((b) => this.place(b)), { gl } = this, mood = this.mood ?? NIGHT, shell = this.shell(angle, low), half = now.flip ? now.h / 4 : now.h / 2;
    const boxes = [...tiles.map((b, i) => { const s = (b.k ?? 1) * t * 0.485, o = THING[b.item.id], q = b.form ?? 0, mix = (x, y) => x + (y * t * 0.5 - x) * q; return [at[i], mix(s, o.w), mix(s, o.h), mix((deep / 2) * (1 - 0.6 * (b.seat ?? 0)) * (b.k ?? 1), Math.max(o.d, 0.07))]; }), [shell, old.full.w / 2, old.full.h / 2, body / 2], ...front.map((m) => [m, now.w / 2, half, body / 2])];
    this.begin({ eye: [W * (p.pool ?? 0.42) + this.look.x * t * 1.6, H * 0.36 + this.look.y * t, wide * 1.6], view, unit: t, floor: p.floor ?? H, pool: [W * (p.pool ?? (W > H ? 0.56 : 0.5)), view.y + p.H * (W > H ? 0.46 : 0.6), wide * mood.pool[0], H * mood.pool[1]], slab: [-t * 1.9, t * 0.95], boxes, mood });
    this.set("uLamp", now.x, now.y - (now.flip ? now.h / 4 : 0), t * 0.9, mood.lamp);
    const all = () => { this.show("old", shell, { kind: 2, self: T, rgb: lin(LOOK.shellOld), tex: "old", size: [old.full.w, old.full.h], dim: 1.15 - 0.45 * low }); for (const [y, h] of [[-0.2, 1], [-0.31, 1.5]]) this.show("btn", chain(shell, move(old.full.w / 2, old.full.h * y, 0)), { kind: 2, self: T, rgb: lin(LOOK.shellOld), tex: "plate" });
      if (now.flip) this.flip(T); else this.show("now", front[0], { kind: 2, self: T + 1, rgb: lin(LOOK.shell), tex: "now", size: [now.w, now.h], glow: 1 });
      tiles.forEach((b, i) => this.tile(at[i], b, i, t)); };
    // 바닥이 화면 밖에 있으면(두 화면 맞대기의 위 화면) 비칠 것도 없다.
    if (p.floor) { this.show("wall", grow(1), { kind: 0 }); all(); return; }
    // 비친 모습을 먼저 그리고, 그 위에 바닥을 조금 비치게 덮은 다음, 진짜를 그린다.
    this.set("uFlip", 1); all(); this.show("wall", grow(1), { kind: 0 }); this.set("uFlip", 0); gl.clear(gl.DEPTH_BUFFER_BIT);
    this.set("uGloss", mood.gloss); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); this.show("wall", grow(1), { kind: 0 }); gl.disable(gl.BLEND); all();
  }
  // 하양에서 노랑으로 바뀌는 동안 살구색을 거치지 않게 눈에 보이는 밝기로 섞는다.
  tile(model, { item, seat = 0, lift = 0, tone = 0, l = 0, form = 0 }, self, t) {
    const { gl } = this, j = ITEMS.findIndex((x) => x.id === item.id), o = THING[item.id], kept = lin(LOOK.kept), gone = lin(LOOK.gone);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex.things); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tex.relief); gl.activeTexture(gl.TEXTURE0);
    const [, , , curl] = o.mat, way = 0.7 + j * 1.3; this.set("uMat", ...o.mat); this.set("uBend", Math.cos(way), Math.sin(way), curl / t);
    const look = { kind: 1, self, size: [t, t], big: [o.w * t, o.h * t], form: Math.max(0, Math.min(1, (form - 0.36) / 0.28)), cell2: [j % 4, j >> 2, 1 / 4, 1 / 2], rgb: kept.map((w, c) => { const from = w ** (1 / 2.2), to = gone[c] ** (1 / 2.2); return (from + (to - from) * tone) ** 2.2; }), cell: [j % 4, j >> 2, 1 / 4, 1 / 2], turn: l, thick: 1 - 0.6 * seat, glow: lift * 0.06 }; this.show(item.id, model, look);
    this.set("uBend", 0, 0, 0);
  }
  // 휴대폰 화면 위로 떨어지는 조각과 그 그림자만 그린다. 바탕은 투명해서 뒤의 글과 빈자리가 보인다(below.js).
  tray(t, W, H) {
    Object.assign(this, { deep: t * 0.36, tray3: { t, W, H } }); this.shapes(t, 0.97, 0.29, 0.12); this.put("wall", sweep(H * 3, t * 0.2, t, t)); const paint = () => { this.paint("faces", faces()); this.printed(); this.again?.(); }; paint();
    document.fonts?.load(`700 40px ${FONT}`, "카톡 대화").then(paint);
  }
  drop(tiles) {
    const { t, W, H } = this.tray3, at = tiles.map((b) => chain(move(b.x * t, b.y * t, t * (0.16 - 0.24 * b.seat)), ry(0.16 * (1 - b.seat)), rx(-0.12 * (1 - b.seat)), rz(b.a)));
    this.begin({ eye: [W * 0.5, H * 0.45, H * 2.4], view: { x: 0, y: 0, W, H }, unit: t, floor: H * 3, pool: [0, 0, 1e4, 1e4], slab: [-t, t], clear: 0.62, mood: { ...NIGHT, pool: [100, 100] }, boxes: at.map((m, i) => { const o = THING[tiles[i].item.id], q = tiles[i].form; return [m, t * (0.485 + (o.w / 2 - 0.485) * q), t * (0.485 + (o.h / 2 - 0.485) * q), t * (0.18 + (o.d / 2 - 0.18) * q)]; }) });
    tiles.forEach((b, i) => this.tile(at[i], b, i, t)); this.show("wall", grow(1), { kind: 0 });
  }
  // 조각 하나를 비스듬히 본 모습. 글 옆에 놓는 그림(scripts/build-pictures.mjs)을 같은 재질과 빛으로 찍을 때 쓴다.
  portrait(i, tone, size) {
    const id = ITEMS[i].id, o = THING[id], t = size * Math.min(0.8 / o.w, 0.68 / o.h); this.deep = t * 0.42; this.shapes(t, 1, 0.28, 0.08); this.paint("faces", faces(false)); this.printed();
    this.begin({ eye: [size / 2, size / 2, size * 5], view: { x: 0, y: 0, W: size, H: size }, unit: t, floor: 1e5, pool: [0, 0, 1e4, 1e4], slab: [-1, 1], boxes: [] });
    this.tile(chain(move(size * 0.5, size * 0.47, 0), rx(-0.24), ry(-0.4)), { item: ITEMS[i], tone, form: 1 }, -1, t);
  }
  // 바닥에 쌓인 조각 더미. 바탕은 투명하고 그림자만 남는다. 하위 쪽 머리에 놓는 그림을 찍을 때 쓴다.
  pile(tiles, t, W, H, floor) {
    this.deep = t * 0.36; this.shapes(t, 0.97, 0.29, 0.12); this.printed(); this.put("wall", sweep(floor, t * 3.4, t * 9, t * 2.6)); this.paint("faces", faces());
    const at = tiles.map((b) => chain(move(b.x, b.y, 0), ry(0.24), rx(-0.12), rz(b.a))); this.begin({ eye: [W * 0.2, floor - t * 2.6, W * 2], view: { x: 0, y: 0, W, H }, unit: t, floor, pool: [0, 0, 1e4, 1e4], slab: [-t, t], boxes: at.map((m, i) => { const o = THING[tiles[i].item.id]; return [m, (o.w * t) / 2, (o.h * t) / 2, (o.d * t) / 2]; }), clear: 1, mood: { ...NIGHT, pool: [100, 100] } });
    tiles.forEach((b, i) => this.tile(at[i], b, i, t)); this.show("wall", grow(1), { kind: 0 });
  }
  flip(T) {
    const { p: { now, t }, key: { w, h }, body, front: [up, low] } = this, half = now.h / 2, rgb = lin(LOOK.shell), size = [now.w, half];
    this.show("half", up, { kind: 2, self: T + 1, rgb, tex: "now", size, glow: 1 }); this.show("half", low, { kind: 2, self: T + 2, rgb, tex: "plate", size });
    this.show("hinge", chain(this.nowAt, move(0, 0, this.glass - body * 0.08)), { kind: 2, self: T + 1, rgb, tex: "plate", size });
    KEYS.forEach(([a], i) => { if (i === 4) return; const c = i % 3, r = (i / 3) | 0, big = i === 1, x = (c - 1) * w, y = -half / 2 + t * 0.2 + (r + (big ? 1 : 0.5)) * h; this.show(big ? "round" : "key", chain(low, move(x, y, body / 2 + t * 0.03)), { kind: 3, self: T + 2, rgb: lin(a === "통화" ? "#1f6b4c" : a === "종료" ? "#8c3a32" : LOOK.key), tex: "keys", size: big ? [w * 0.94, h * 1.78] : [w * 0.9, h * 0.82], cell: [c, r, 1 / 3, 1 / 6] }); });
  }
}
