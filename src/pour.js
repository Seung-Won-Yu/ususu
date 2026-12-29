// 옛 폰을 기울이면 내용물이 쏟아진다. 새 폰으로 옮겨지는 것은 제자리를 찾아가고, 나머지는 바닥에 쌓인다.
// 화면을 그리지 않고 위치만 계산해, 브라우저와 미리 그려 둔 그림이 같은 장면을 쓴다.
import { World, box } from "./world.js";
import { THING } from "./things.js";
// 다 쏟은 옛 폰은 거꾸로 기울어진 채 멈춘다. 멈춘 그림 한 장만 보아도 쏟았다는 것을 알 수 있다.
export const LEAN = 2.5;
export const POUR = 2.95; // 쏟을 때 옛 폰이 도는 각(라디안)
export const STEP = 1 / 120;
export const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

// 무대 크기에서 새 폰에 꽂히는 조각의 크기(t)와 두 폰의 자리를 정한다. 조각은 두 줄로 네 층이고, 화면 맨 위에 시계 줄(head)이 있다.
// 글이 무대 옆에 있으면(open) 옛 폰을 앞으로 당겨 크게(u) 그리고 위쪽은 화면 밖으로 잘린다. 글이 무대 위에 있으면 무대 안에 다 들어온다.
// 옛 폰은 조각이 든 칸의 가운데를 축으로 돌므로, 폰 그림은 시계 줄의 반(shift)만큼 위로 올려 그린다. drop은 다 쏟은 뒤 물러나는 거리다.
export function plan(W, H, flip = false, open = false) {
  const t = Math.round(Math.max(42, Math.min(112, W / 6.1, H / (open ? 6.7 : 7.5)))), big = (u) => { const g = Math.max(3, Math.round(u * 0.07)), b = Math.round(u * 0.13), head = Math.round(u * 0.3), w = u * 2 + g * 3, h = u * 4 + g * 5; return { g, b, head, w, h, full: { w: w + b * 2, h: h + b * 2 + head } }; };
  const u = Math.round(t * (open ? 1.34 : 1.04)), { g, b, head, full } = big(t), o = big(u), now = flip ? { w: Math.round(t * 2.24), h: Math.round(t * 4.7) } : full;
  const nx = W - now.w / 2 - Math.max(2, Math.min(W * 0.05, W - now.w - full.w * 1.75)), left = nx - now.w / 2, oy = open ? H - t * 2.5 - o.h / 2 : o.h / 2 + o.b + o.head + u * 0.1;
  return { W, H, t, u, g, b, head, open, spill: open ? Math.max(0, Math.min(t * 1.35, (W - 620) * 0.7)) : 0, shift: o.head / 2, drop: open ? -u * 0.3 : 0, old: { x: open ? left * 0.31 : Math.max(o.full.w / 2 + 2, left * 0.47), y: Math.round(oy), ...o }, now: { x: nx, y: H - now.h / 2 - 2, ...now, flip } };
}
// 새 폰 화면에서 i번째 조각이 들어갈 자리. 폴더폰은 위쪽 화면이 작아 조각도 작아진다.
export function slot({ t, g, b, head, now }, i) {
  if (!now.flip) return { x: now.x + (i % 2 ? 1 : -1) * (t + g) / 2, y: now.y - now.h / 2 + b + head + g + t / 2 + (i >> 1) * (t + g), k: 1 };
  const s = (now.w - b * 2) / 3.36, step = s * 1.09;
  return { x: now.x + ((i % 3) - 1) * step, y: now.y - now.h / 2 + b + s * 0.62 + ((i / 3) | 0) * step, k: s / t };
}

export class Pour {
  constructor(p, items, seed = 5) {
    Object.assign(this, { p, angle: 0, time: 0, world: new World(), walls: [], tiles: [] });
    const { world, p: { W, H, t, u, old, now } } = this, g = old.g, wall = 60, held = (b) => b.item && !b.free;
    this.floor = world.add(box(W / 2, H + 100, W * 3, 200, { friction: 0.3, skip: held }));
    this.sides = [world.add(box(-100 - this.p.spill, H / 2, 200, H * 6, { friction: 0.1, skip: held })), world.add(box(W + 100, H / 2, 200, H * 6, { friction: 0.1, skip: held }))];
    this.lid = world.add(box(W / 2, -H * 2, W * 3, 80, { skip: held }));
    this.phone = world.add(box(now.x, now.y, now.w, now.h, { friction: 0.05, bounce: 0.25, skip: held }));
    this.roof = world.add(box(now.x + now.w * 0.1, now.y - now.h / 2 - 4, now.w * 1.3, 20, { a: -0.3, friction: 0.01, bounce: 0.3, skip: held }));
    // 옛 폰은 위가 열린 통이다. 벽 셋이 가운데를 축으로 함께 돈다.
    for (const [x, y, w, h] of [[-old.w / 2 - wall / 2, 0, wall, old.h + wall], [old.w / 2 + wall / 2, 0, wall, old.h + wall], [0, old.h / 2 + wall / 2, old.w + wall * 2, wall]]) this.walls.push(Object.assign(world.add(box(0, 0, w, h, { friction: 0.03, bounce: 0, skip: (b) => b.free })), { ox: x, oy: y }));
    this.turn(0, 0);
    this.tiles = items.map((item, i) => world.add(box(0, old.y - old.h / 2 + g + u / 2 + (i >> 1) * (u + g), u, u, { k: u / t, form: 0, mass: 1, friction: 0.24, bounce: 0.3, item, i })));
    this.shake(seed);
    // 바닥이나 먼저 떨어진 조각에 닿는 순간, 따라오지 못한 것이 된다.
    world.onHit = (A, B) => { for (const [b, o] of [[A, B], [B, A]]) if (b.item && b.free && !b.hit && (o === this.floor || o.hit)) { b.hit = true; this.onLand?.(b); } };
  }
  // 씨앗이 같으면 늘 똑같이 쏟아진다. 쏟기 전에만 바꾼다.
  shake(seed) {
    let n = seed; this.rnd = () => (n = (n * 16807) % 2147483647) / 2147483647 - 0.5; const { old, u, g } = this.p;
    this.tiles.forEach((b, i) => { b.x = old.x + ((i % 2 ? 1 : -1) * (u + g)) / 2 + this.rnd(); b.a = this.rnd() * 0.02; });
  }
  // 흩어진 모습이 얼마나 읽기 어려운가. 글자가 누웠거나 뒤집혔거나 높이 쌓였거나, 화면에 없는 벽에 기댔으면 커진다.
  get mess() { let n = 0, top = this.p.H; for (const b of this.left) { n += b.item.id === "talk" && Math.cos(b.a) < 0.5 ? 3 : Math.abs(Math.sin(b.a)) > 0.5 ? 1 : 0; top = Math.min(top, b.y - Math.abs(b.hh * Math.cos(b.a)) - Math.abs(b.hw * Math.sin(b.a))); } if (this.p.open) for (const { A, B, at } of this.world.pairs.values()) if (this.sides.includes(A) || this.sides.includes(B)) n += at.length ? 0.9 : 0; return n + Math.max(0, (this.p.H - top) / this.p.t - 2.3) * 1.2; }
  turn(a, dt) {
    const { old } = this.p, c = Math.cos(a), s = Math.sin(a), w = dt ? (a - this.angle) / dt : 0;
    for (const b of this.walls) { b.x = old.x + c * b.ox - s * b.oy; b.y = old.y + s * b.ox + c * b.oy; b.a = a; b.w = w; b.vx = -w * (b.y - old.y); b.vy = w * (b.x - old.x); }
    this.angle = a;
  }
  inside(b) { const { old, u: t } = this.p, c = Math.cos(this.angle), s = Math.sin(this.angle), dx = b.x - old.x, dy = b.y - old.y; return Math.abs(c * dx + s * dy) < old.w / 2 + t && -s * dx + c * dy > -old.h / 2 + t * 0.45; }
  // 폰 밖으로 나온 것은 앱 단추에서 물건으로 커진다. 부딪히는 크기도 함께 바뀐다. 떨어지는 동안과 떨어진 직후에는 바로 서려고 돈다.
  // 말풍선이 아니면 뒤집혀도 된다. 글자는 멈춘 뒤에 다시 돌려 읽히게 한다.
  grow(b, dt) {
    const talk = b.item.id === "talk", d = talk ? Math.atan2(Math.sin(b.a), Math.cos(b.a)) : Math.atan(Math.tan(b.a)), age = this.time - b.out;
    const { t, u } = this.p, o = THING[b.item.id];
    if (b.form < 1) { b.form = Math.min(1, b.form + dt / 0.22); const q = b.form; b.hw = (u + (o.w * t - u) * q) / 2; b.hh = (u + (o.h * t - u) * q) / 2; b.ii = ((talk ? 1.2 : 3) * b.im) / (b.hw * b.hw + b.hh * b.hh); }
    if (!b.hit) b.w += (-d * 15 - b.w) * Math.min(1, dt * 11); else if (age < 2 && Math.abs(d) > 0.3) b.w -= Math.sign(d) * (talk ? 110 : 60) * dt;
  }
  // 무게 가운데가 받치는 점들 밖에 있는데 거의 멈췄으면 그쪽으로 마저 넘어뜨린다. 모서리로 선 채 굳지 않는다.
  settle(b, dt) {
    let lo = Infinity, hi = -Infinity; for (const { A, B, at } of this.world.pairs.values()) if (A === b || B === b) for (const c of at) { lo = Math.min(lo, c.x); hi = Math.max(hi, c.x); }
    const off = b.x < lo - 2 ? -1 : b.x > hi + 2 ? 1 : 0; if (off && lo < Infinity) { b.w += off * 9 * dt; b.vx += off * 60 * dt; b.rest = 0; }
  }
  // 한 걸음 나아가고, 새 폰으로 옮겨질 조각을 돌려준다.
  tick(dt, a = this.angle) {
    this.time += dt; this.turn(a, dt); this.world.step(dt);
    const going = [];
    for (const b of this.tiles) {
      if (b.in) continue;
      if (!b.free && (!this.inside(b) || (this.angle > 2.4 && b.rest > 0.15))) { b.free = true; b.out = this.time; b.vx += this.rnd() * (this.p.spill ? 1100 : 420); b.w += this.rnd() * 9; }
      if (b.free && !b.item.kept) { this.grow(b, dt); if (b.hit && this.time - b.out < 6) this.settle(b, dt); }
      if (b.free && b.item.kept && this.time - b.out > 0.06) { this.take(b); going.push(b); }
      // 옛 폰 안에서 이미 멈춘 채 풀려난 조각은 새로 부딪히지 않으므로, 멈춘 것을 떨어진 것으로 친다.
      else if (b.free && !b.hit && b.rest > 0.15) { b.hit = true; this.onLand?.(b); }
    }
    return going;
  }
  take(b) { this.world.drop(b); b.in = true; b.free = true; }
  // 챙긴 것을 되돌리면 옛 폰 아래에서 다시 떨어진다.
  give(b) { const { old, t, u, drop } = this.p; Object.assign(b, { k: u / t, form: 0, x: old.x + Math.sin(LEAN) * old.h * 0.42, y: old.y + drop - Math.cos(LEAN) * old.h * 0.42, a: 0.3, vx: 0, vy: 0, w: 1, in: false, hit: false, rest: 0 }); this.world.add(b); }
  lean(x, y) { this.world.gx = x; this.world.gy = y; for (const b of this.tiles) b.rest = 0; }
  get left() { return this.tiles.filter((b) => !b.in); }
  get empty() { return this.tiles.every((b) => b.free); }
}
export const swing = (i) => POUR * ease(Math.min(1, (i * STEP) / 1.35)); // i번째 걸음에서 옛 폰이 기운 각
// 끝까지 쏟은 모습을 한 번에 계산한다. 미리 그려 둔 그림과, 움직임을 줄인 화면에서 쓴다.
export function settled(p, items, seed) {
  const s = new Pour(p, items, seed);
  for (let i = 0; i < 1400; i++) { s.tick(STEP, swing(i)); if (i > 300 && s.empty && s.world.still()) break; }
  return s;
}
// 여러 번 미리 쏟아 보고 글자가 가장 잘 읽히는 씨앗을 고른다. 한 번에 하나씩 하므로 화면이 멈추지 않는다.
export class Hunt {
  n = 0; mess = Infinity; seed = 5;
  constructor(p, items) { Object.assign(this, { p, items }); }
  get done() { return this.mess < 0.4 || this.n >= 24; }
  next() { const seed = 5 + this.n++ * 7, s = settled(this.p, this.items, seed); if (s.mess < this.mess) Object.assign(this, { mess: s.mess, seed, best: s }); return this; }
  all(n = 24) { while (!this.done && this.n < n) this.next(); return this.best; }
}
