// 네모난 조각이 서로 부딪히고 쌓이는 2차원 물리. 라이브러리 없이 필요한 만큼만 담았다.
// 접촉은 분리축으로 찾고, 충격량을 나눠 여러 번 푼다(Box2D Lite와 같은 방식). 단위는 화면 px과 초다.
const G = 2600, SLOP = 0.6, PUSH = 0.18, TURNS = 10;
const dot = (ax, ay, bx, by) => ax * bx + ay * by;

export const box = (x, y, w, h, { a = 0, mass = 0, friction = 0.45, bounce = 0.12, ...rest } = {}) => ({
  x, y, a, hw: w / 2, hh: h / 2, vx: 0, vy: 0, w: 0, friction, bounce, rest: 0,
  im: mass ? 1 / mass : 0, ii: mass ? 12 / (mass * (w * w + h * h)) : 0, ...rest,
});

// 두 네모의 접점. 겹치지 않으면 빈 배열이다.
export function touch(A, B) {
  const ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(B.a), sb = Math.sin(B.a), dx = B.x - A.x, dy = B.y - A.y;
  const reach = Math.hypot(A.hw, A.hh) + Math.hypot(B.hw, B.hh);
  if (dx * dx + dy * dy > reach * reach) return [];
  const dax = ca * dx + sa * dy, day = -sa * dx + ca * dy, dbx = cb * dx + sb * dy, dby = -sb * dx + cb * dy;
  const c = Math.abs(ca * cb + sa * sb), s = Math.abs(sa * cb - ca * sb);
  const fax = Math.abs(dax) - A.hw - c * B.hw - s * B.hh, fay = Math.abs(day) - A.hh - s * B.hw - c * B.hh;
  const fbx = Math.abs(dbx) - B.hw - c * A.hw - s * A.hh, fby = Math.abs(dby) - B.hh - s * A.hw - c * A.hh;
  if (fax > 0 || fay > 0 || fbx > 0 || fby > 0) return [];
  // 가장 얕게 겹친 면을 고른다. 비슷하면 앞에 고른 면을 지켜 떨림을 막는다.
  let sep = fax, axis = 0, nx = dax > 0 ? ca : -ca, ny = dax > 0 ? sa : -sa;
  if (fay > 0.95 * sep + 0.01 * A.hh) { sep = fay; axis = 1; nx = day > 0 ? -sa : sa; ny = day > 0 ? ca : -ca; }
  if (fbx > 0.95 * sep + 0.01 * B.hw) { sep = fbx; axis = 2; nx = dbx > 0 ? cb : -cb; ny = dbx > 0 ? sb : -sb; }
  if (fby > 0.95 * sep + 0.01 * B.hh) { sep = fby; axis = 3; nx = dby > 0 ? -sb : sb; ny = dby > 0 ? cb : -cb; }
  const onA = axis < 2, R = onA ? A : B, I = onA ? B : A, cr = onA ? ca : cb, sr = onA ? sa : sb, ci = onA ? cb : ca, si = onA ? sb : sa;
  const fx = onA ? nx : -nx, fy = onA ? ny : -ny, flat = axis % 2 === 0;
  const front = dot(R.x, R.y, fx, fy) + (flat ? R.hw : R.hh), tx = flat ? -sr : cr, ty = flat ? cr : sr;
  const side = dot(R.x, R.y, tx, ty), ext = flat ? R.hh : R.hw;
  // 맞닿은 쪽 면의 두 끝
  const lx = -(ci * fx + si * fy), ly = -(-si * fx + ci * fy);
  const [p, q] = Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? [[I.hw, -I.hh], [I.hw, I.hh]] : [[-I.hw, I.hh], [-I.hw, -I.hh]]) : ly > 0 ? [[I.hw, I.hh], [-I.hw, I.hh]] : [[-I.hw, -I.hh], [I.hw, -I.hh]];
  let pts = [p, q].map(([u, v]) => [I.x + ci * u - si * v, I.y + si * u + ci * v]);
  for (const [sx, sy, off] of [[-tx, -ty, -side + ext], [tx, ty, side + ext]]) {
    const d0 = dot(sx, sy, ...pts[0]) - off, d1 = dot(sx, sy, ...pts[1]) - off, out = [];
    if (d0 <= 0) out.push(pts[0]);
    if (d1 <= 0) out.push(pts[1]);
    if (d0 * d1 < 0) { const k = d0 / (d0 - d1); out.push([pts[0][0] + k * (pts[1][0] - pts[0][0]), pts[0][1] + k * (pts[1][1] - pts[0][1])]); }
    if (out.length < 2) return [];
    pts = out;
  }
  return pts.flatMap(([x, y], i) => { const gap = dot(fx, fy, x, y) - front; return gap <= 0 ? [{ x: x - gap * fx, y: y - gap * fy, nx, ny, gap, id: axis * 2 + i, pn: 0, pt: 0 }] : []; });
}

export class World {
  bodies = []; pairs = new Map(); gx = 0; gy = 1; onHit = null;
  add(b) { b.key = (this.last = (this.last ?? 0) + 1); this.bodies.push(b); return b; }
  drop(b) { this.bodies = this.bodies.filter((x) => x !== b); for (const [k, p] of this.pairs) if (p.A === b || p.B === b) this.pairs.delete(k); }
  step(dt) {
    const all = this.bodies;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const A = all[i], B = all[j], k = A.key * 4096 + B.key;
      if ((!A.im && !B.im) || (A.skip && A.skip(B)) || (B.skip && B.skip(A))) { this.pairs.delete(k); continue; }
      const now = touch(A, B), old = this.pairs.get(k);
      if (!now.length) { this.pairs.delete(k); continue; }
      if (old) for (const c of now) { const was = old.at.find((o) => o.id === c.id); if (was) { c.pn = was.pn; c.pt = was.pt; } }
      else this.onHit?.(A, B);
      this.pairs.set(k, { A, B, at: now, mu: Math.sqrt(A.friction * B.friction), e: old ? 0 : Math.max(A.bounce, B.bounce) });
    }
    for (const b of all) if (b.im) { b.vx += G * this.gx * dt; b.vy += G * this.gy * dt; }
    for (const { A, B, at, e } of this.pairs.values()) for (const c of at) {
      const ax = c.x - A.x, ay = c.y - A.y, bx = c.x - B.x, by = c.y - B.y, an = ax * c.ny - ay * c.nx, bn = bx * c.ny - by * c.nx, at2 = ax * -c.nx - ay * c.ny, bt = bx * -c.nx - by * c.ny;
      c.mn = 1 / (A.im + B.im + A.ii * an * an + B.ii * bn * bn);
      c.mt = 1 / (A.im + B.im + A.ii * at2 * at2 + B.ii * bt * bt);
      c.bias = (-PUSH / dt) * Math.min(0, c.gap + SLOP);
      const vn = (B.vx - B.w * by - A.vx + A.w * ay) * c.nx + (B.vy + B.w * bx - A.vy - A.w * ax) * c.ny;
      if (vn < -120) c.bias = Math.max(c.bias, -e * vn);
      push(A, B, c, c.pn * c.nx + c.pt * c.ny, c.pn * c.ny - c.pt * c.nx);
    }
    for (let n = 0; n < TURNS; n++) for (const { A, B, at, mu } of this.pairs.values()) for (const c of at) {
      let [vx, vy] = slip(A, B, c);
      const pn = Math.max(0, c.pn + c.mn * (-(vx * c.nx + vy * c.ny) + c.bias)), d = pn - c.pn;
      c.pn = pn; push(A, B, c, d * c.nx, d * c.ny);
      [vx, vy] = slip(A, B, c);
      const cap = mu * c.pn, pt = Math.max(-cap, Math.min(cap, c.pt - c.mt * (vx * c.ny - vy * c.nx))), t = pt - c.pt;
      c.pt = pt; push(A, B, c, t * c.ny, -t * c.nx);
    }
    for (const b of all) if (b.im) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      // 거의 멈춘 조각은 더 빨리 가라앉혀 떨지 않게 한다.
      const calm = Math.hypot(b.vx, b.vy) + Math.abs(b.w) * b.hw < 40 ? 0.96 : 0.999; b.vx *= calm; b.vy *= calm; b.w *= calm;
      b.rest = Math.hypot(b.vx, b.vy) + Math.abs(b.w) * b.hw < 14 ? b.rest + dt : 0;
    }
  }
  still(sec = 0.35) { return this.bodies.every((b) => !b.im || b.rest > sec); }
}
const slip = (A, B, c) => [B.vx - B.w * (c.y - B.y) - A.vx + A.w * (c.y - A.y), B.vy + B.w * (c.x - B.x) - A.vy - A.w * (c.x - A.x)];
function push(A, B, c, px, py) {
  A.vx -= A.im * px; A.vy -= A.im * py; A.w -= A.ii * ((c.x - A.x) * py - (c.y - A.y) * px);
  B.vx += B.im * px; B.vy += B.im * py; B.w += B.ii * ((c.x - B.x) * py - (c.y - B.y) * px);
}
