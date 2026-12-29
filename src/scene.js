// 장면을 SVG로 그린다. 서버에서는 다 쏟아진 모습을 미리 그려 두고, 브라우저에서는 같은 그림을 움직인다.
import { ITEMS, esc, topic } from "./rules.js";
import { Hunt, LEAN, POUR, Pour, STEP, ease, plan, slot, swing } from "./pour.js";
import { SHAPE } from "./glyphs.js";
import { THING } from "./things.js";
// 글 옆에 놓는 조각 그림. 첫 화면과 같은 렌더러로 찍은 것이고, 자리는 style.css가 정한다.
// 입체로 못 그리는 기기에서 두 화면 맞대기의 조각을 그림으로 놓는다.
export const drops = (root, items, white) => root.classList.add("is-flat") ?? items.map((i, n) => { const el = document.createElement("div"); el.className = "drop"; el.innerHTML = cube(i.id, white(n)); root.append(el); return el; });
export const cube = (id, white) => `<span class="cube${white ? " is-white" : ""}" data-i="${id}" aria-hidden="true"></span>`;
export const solid = (id) => `<path fill-rule="evenodd" d="${SHAPE[id]}"/>`;
const f = (n) => Math.round(n * 100) / 100, rect = (x, y, w, h, r, c = "") => `<rect${c && ` class="${c}"`} x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(r)}"/>`;
const pose = (b, k = 1) => `translate(${f(b.x)} ${f(b.y)}) rotate(${f((b.a * 180) / Math.PI)})${k === 1 ? "" : ` scale(${f(k)})`}`;
// 거꾸로 멈춘 조각은 앞면만 돌려 바로 읽히게 한다.
const up = (b) => -Math.round(b.a / Math.PI) * Math.PI;
const turn = (b) => `rotate(${f(((b.l ?? 0) * 180) / Math.PI)})`;
const cls = (b) => `tile${b.in ? " is-in" : b.hit ? " is-gone" : ""}`;

// 입체로 못 그리는 기기에서 보이는 그림이자, 입체 그림 위에서 누르는 자리다. 물건이 된 조각은 그 크기만큼 넓어진다.
const sizes = (t, b) => { const q = b.form ?? 0, o = THING[b.item.id]; return [t + (o.w * t - t) * q, t + (o.h * t - t) * q, t * (0.27 + (o.r - 0.27) * q)]; };
const scale = (b) => { const k = b.k ?? 1; return k + (1 - k) * (b.form ?? 0); };
const tile = ({ t }, b, tag = "a") => { const [w, h, r] = sizes(t, b); return `<${tag} class="${cls(b)}" data-t="${b.item.id}"${tag === "a" ? ` href="#it-${b.item.id}" tabindex="-1"` : ""} transform="${pose(b, scale(b))}">${rect(-w / 2, -h / 2, w, h, r)}<g class="face" transform="${turn(b)}"><g class="glyph" transform="translate(${f(-t * 0.23)} ${f(-t * 0.37)}) scale(${f((t * 0.46) / 24)})">${solid(b.item.id)}</g><text y="${f(t * 0.34)}" font-size="${f(t * 0.212)}">${b.item.short ?? b.item.label}</text></g></${tag}>`; };
const camera = (kind, y, t) => (kind === "iphone" ? rect(-t * 0.26, y, t * 0.52, t * 0.13, t * 0.065, "cam") : `<circle class="cam" cy="${f(y + t * 0.05)}" r="${f(t * 0.05)}"/>`);
// 빈자리에는 거기 있어야 할 것의 윤곽만 남긴다.
const ghost = (i, x, y, t) => (ITEMS[i] ? `<g class="glyph ghost" transform="translate(${f(x - t * 0.23)} ${f(y - t * 0.23)}) scale(${f((t * 0.46) / 24)})">${solid(ITEMS[i].id)}</g>` : "");
function body({ t, g, b, head }, w, h, kind, c) { const top = -h / 2 + b + head + g, cells = Array.from({ length: 8 }, (_, i) => rect((i % 2 ? g / 2 : -g / 2 - t), top + (i >> 1) * (t + g), t, t, t * 0.27, "slot") + ghost(i, (i % 2 ? 1 : -1) * (t + g) / 2, top + t / 2 + (i >> 1) * (t + g), t)).join(""); return `${rect(-w / 2, -h / 2, w, h, t * (kind === "iphone" ? 0.36 : 0.26), c)}${cells}`; }
function flip({ t, b, now }) {
  const { w, h } = now, s = (w - b * 2) / 3.36, half = h * 0.5, kw = (w - b * 2.6) / 3, kh = (half - b * 2.4) / 5;
  const keys = Array.from({ length: 15 }, (_, i) => rect(-w / 2 + b * 1.3 + (i % 3) * kw + kw * 0.07, b * 1.2 + ((i / 3) | 0) * kh + kh * 0.12, kw * 0.86, kh * 0.76, kh * 0.24, "key")).join("");
  const cells = Array.from({ length: 9 }, (_, i) => rect(((i % 3) - 1) * s * 1.09 - s / 2, -h / 2 + b + s * 0.12 + ((i / 3) | 0) * s * 1.09, s, s, s * 0.2, "slot") + ghost(i, ((i % 3) - 1) * s * 1.09, -h / 2 + b + s * 0.62 + ((i / 3) | 0) * s * 1.09, s)).join("");
  return `${rect(-w / 2, -h / 2, w, half - 1.5, t * 0.22, "shell")}${rect(-w / 2, 1.5, w, half - 1.5, t * 0.22, "shell")}${rect(-w * 0.32, -t * 0.06, w * 0.64, t * 0.12, t * 0.04, "hinge")}${cells}${keys}`;
}
const inner = (sim, phone, from, tag) => { const { p } = sim, { now, old, t, b } = p; return `<g transform="translate(${f(now.x)} ${f(now.y)})">${now.flip ? flip(p) : body(p, now.w, now.h, phone.kind, "shell") + camera(phone.kind, -now.h / 2 + b * 0.36 + p.head * 0.4, t)}</g><g data-old transform="${pose({ x: old.x, y: old.y + (sim.low ?? 0) * p.drop, a: sim.angle })}"><g transform="translate(0 ${f(-p.shift)})">${body({ ...p, t: p.u, ...old, old }, old.full.w, old.full.h, from.id, "shell is-old")}</g></g><g data-tiles>${sim.tiles.map((x) => tile(p, x, tag)).join("")}</g><text class="label" x="${f(now.x)}" y="${f(now.y - now.h / 2 - 14)}">${esc(phone.ko)}</text>`; };
const dress = (items, done) => items.map((i) => ({ ...i, kept: i.s === "stay" || (i.s === "gone" && done.includes(i.id)) }));
const seat = (sim, b) => { const s = slot(sim.p, b.i); Object.assign(b, { x: s.x, y: s.y, a: 0, k: s.k, form: 0 }); };
const names = (list) => (list.length ? topic(list.map((i) => i.label).join(", ")) : "");
const alt = (from, phone, items) => `${from.ko} 폰에서 쏟아진 그림. ${names(items.filter((i) => i.s === "stay"))} ${esc(phone.ko)}에 들어가고, ${names(items.filter((i) => i.s !== "stay"))} 바닥에 떨어졌습니다.`;
// 다 쏟아져 멈춘 모습. 서버에서 미리 그릴 때, 움직임을 줄인 기기에서, 보내는 그림을 만들 때 함께 쓴다.
export function rested(p, items, done = [], tries = 4) {
  const sim = new Hunt(p, dress(items, done)).all(tries); sim.turn(LEAN, 0); sim.low = 1;
  for (const b of sim.tiles) { b.in ? seat(sim, b) : (b.l = up(b)); Object.assign(b, { hold: b.free || b.in ? 0 : 1, seat: b.in ? 1 : 0, tone: b.hit && !b.in ? 1 : 0, lift: 0 }); }
  return sim;
}
// 다 쏟아진 뒤의 모습
export function still(W, H, { from, phone, items, done = [] }, tag = "a") {
  const sim = rested(plan(W, H, phone.flip), items, done, undefined);
  return `<svg class="scene" viewBox="0 0 ${W} ${H}" role="group" aria-label="${alt(from, phone, items)}">${inner(sim, phone, from, tag)}</svg>`;
}

export class Stage {
  constructor(svg, { calm = false, studio = null } = {}) {
    Object.assign(this, { svg, calm, studio, seen: true, moves: new Map(), sense: null, slow: 0, aim: { x: 0, y: 0 } });
    if (studio) {
      studio.again = () => this.draw(); studio.canvas.addEventListener("webglcontextlost", () => this.flat());
      // 마우스가 움직이면 보는 자리만 조금 옮긴다. 누르는 자리는 그대로다. 움직임을 줄이라고 한 기기에서는 하지 않는다.
      const hero = studio.canvas.parentElement; if (!calm) { hero.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = hero.getBoundingClientRect(); this.aim = { x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * 2 }; this.run(); }); hero.addEventListener("pointerleave", () => { this.aim = { x: 0, y: 0 }; this.run(); }); }
    }
    svg.addEventListener("pointerdown", (e) => this.grab(e));
    for (const kind of ["pointerover", "pointerout"]) svg.addEventListener(kind, (e) => { if (e.pointerType !== "mouse") return; this.over = kind === "pointerover" ? e.target.closest?.("[data-t]")?.dataset.t : null; this.run(); });
    svg.addEventListener("click", (e) => { if (this.dragged) { e.preventDefault(); this.dragged = false; } }, true);
    // 크기가 그대로여도 위에 안내가 끼어들면 장면의 자리가 밀린다. 그때도 입체 그림을 새 자리에 다시 놓는다.
    const look = new ResizeObserver(() => { const { width, height } = svg.getBoundingClientRect(); if (this.state && width && (Math.abs(width - this.w) > 1 || Math.abs(height - this.h) > 1 || Math.abs(this.drop() - this.off) > 1)) this.load(this.state, { still: true }); }); look.observe(svg); if (studio) look.observe(studio.canvas.parentElement);
    new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; if (this.seen) this.run(); }).observe(svg);
  }
  // 장면이 첫 화면 맨 위에서 얼마나 내려와 있는지
  drop() { return this.studio ? this.svg.getBoundingClientRect().top - this.studio.canvas.getBoundingClientRect().top : 0; }
  load(state, { still = false, hold = 0.45 } = {}) {
    this.state = state; const { width, height } = this.svg.getBoundingClientRect(); if (!width) return; this.off = this.drop();
    Object.assign(this, { w: width, h: height, moves: new Map(), clock: -hold, phase: "pour", lag: 0, last: 0 });
    const p = plan(width, height, state.phone.flip, matchMedia("(min-width: 60.0625rem)").matches), items = dress(state.items, state.done);
    this.svg.setAttribute("viewBox", `0 0 ${f(width)} ${f(height)}`);
    if (still || this.calm) { this.sim = rested(p, state.items, state.done, this.calm ? 8 : 4); this.phase = "rest"; } else { this.sim = new Pour(p, items); this.hunt = new Hunt(p, items); this.beat = 0; }
    for (const b of this.sim.tiles) this.look(b, 1);
    this.sim.onLand = () => this.onLand?.();
    this.svg.innerHTML = inner(this.sim, state.phone, state.from, "a"); this.svg.classList.add("is-live");
    this.old = this.svg.querySelector("[data-old]"); this.els = new Map(this.sim.tiles.map((b) => [b, this.svg.querySelector(`[data-t="${b.item.id}"]`)]));
    if (this.studio) { const hero = this.studio.canvas.getBoundingClientRect(), at = this.svg.getBoundingClientRect(); try { this.studio.load(p, state.from, state.phone, { x: at.left - hero.left, y: at.top - hero.top, W: hero.width, H: hero.height }); this.svg.classList.add("is-3d"); } catch (e) { console.error(e); this.flat(); } }
    this.draw(); if (this.phase !== "rest") this.run();
  }
  // 말풍선에 적은 말이 바뀌면 앞면 그림만 다시 그린다.
  say() { this.studio?.draws(); this.draw(); }
  // 그래픽 장치를 잃으면 SVG 그림으로 돌아간다.
  flat() { this.studio?.canvas.remove(); this.studio = null; this.svg.classList.remove("is-3d"); if (this.sim) this.draw(); }
  // 느린 기기에서는 움직이는 동안만 해상도를 낮추고, 멈추면 선명하게 한 번 더 그린다.
  pace(gap) { const s = this.studio; if (!s || gap > 0.5) return; this.slow = gap > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 0.5); if (this.slow > 6 && this.quick !== 0.5) { this.quick = this.quick ? 0.5 : 0.75; this.slow = 0; } s.sharp = this.quick ?? 1; }
  gaze() { const s = this.studio; if (!s) return false; let far = false; for (const k of ["x", "y"]) { const d = this.aim[k] - s.look[k]; if (Math.abs(d) < 0.004) s.look[k] = this.aim[k]; else { s.look[k] += d * 0.07; far = true; } } return far; }
  run() { if (!this.on && this.seen && this.sim) { this.on = true; this.last = 0; requestAnimationFrame((n) => this.frame(n)); } }
  frame(now) {
    if (!this.seen) { this.on = false; return; }
    if (this.last) this.pace((now - this.last) / 1000); const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60; this.last = now; this.lag += dt;
    if (this.phase === "pour" && this.clock < 0 && !this.hunt.done) this.hunt.next();
    while (this.lag >= STEP) { this.lag -= STEP; this.step(); }
    const gaze = this.gaze(); this.draw();
    const busy = gaze || this.moves.size || this.phase !== "rest" || this.sense || this.held || !this.sim.world.still() || this.sim.tiles.some((b) => b.turning || b.busy);
    if (busy) requestAnimationFrame((n) => this.frame(n)); else { this.on = false; if (this.studio && this.studio.sharp !== 1) { this.studio.sharp = 1; this.draw(); } }
  }
  step() {
    const { sim } = this; let a = sim.angle; this.clock += STEP;
    if (this.phase === "pour" && this.clock < 0) return; // 쏟기 전에 잠깐, 옛 폰에 든 것을 읽을 틈을 준다
    if (this.phase === "pour") { if (!this.beat) sim.shake(this.hunt.seed); a = swing(this.beat++); if (this.clock > 1.7 && sim.empty) { this.phase = "back"; this.clock = 0; this.onDone?.(); } }
    else if (this.phase === "back") { a = LEAN + (POUR - LEAN) * (1 - ease(Math.max(0, Math.min(1, (this.clock - 0.25) / 0.9)))); sim.low = ease(Math.max(0, Math.min(1, (this.clock - 0.1) / 1.1))); if (this.clock > 1.25) { this.phase = "rest"; a = LEAN; sim.low = 1; } }
    else if (this.phase === "hand") { a += (this.want - a) * 0.07; if (sim.empty && !this.told) { this.told = true; this.onDone?.(); } }
    if (this.held) { const { b, x, y } = this.held; b.vx = (x - b.x) * 14; b.vy = (y - b.y) * 14; b.w *= 0.9; b.rest = 0; }
    for (const b of sim.tick(STEP, a)) this.fly(b);
    for (const b of sim.tiles) { const to = b.in ? 0 : b.hit && b.rest > 0.05 ? up(b) : null; if (to !== null && b.l !== to) { b.l ??= 0; const d = to - b.l; b.l = Math.abs(d) < 0.01 ? to : b.l + d * 0.09; b.turning = b.l !== to; } }
    for (const b of sim.tiles) this.look(b);
    for (const [b, m] of this.moves) { m.u = Math.min(1, m.u + STEP / 0.5); const e = 1 - Math.pow(1 - m.u, 3); b.x = m.x + (m.to.x - m.x) * e; b.y = m.y + (m.to.y - m.y) * e; b.a = m.a * (1 - e); b.k = m.k + (m.to.k - m.k) * e; b.seat = e; b.air = Math.sin(Math.PI * Math.pow(m.u, 0.7)); if (m.u === 1) { b.air = 0; this.moves.delete(b); } }
  }
  // 입체로 보일 때만 쓰는 값: 폰에 붙은 정도(hold, seat), 노랑이 든 정도(tone), 들린 정도(lift)
  look(b, k = 0.055) {
    const to = { hold: b.free || b.in ? 0 : 1, seat: b.in ? 1 : 0, tone: b.hit && !b.in ? 1 : 0, lift: this.over === b.item.id && !b.in && b.free ? 1 : 0 }; b.busy = false;
    if (b.in && b.form) b.form = Math.max(0, b.form - 0.03);
    for (const n in to) { if (n === "seat" && this.moves.has(b)) continue; const was = b[n] ?? 0, d = to[n] - was; b[n] = Math.abs(d) < 0.004 ? to[n] : was + d * k * (n === "hold" ? 1.6 : 1); if (b[n] !== to[n]) b.busy = true; }
  }
  fly(b) { const a = Math.atan2(Math.sin(b.a), Math.cos(b.a)); this.moves.set(b, { u: 0, x: b.x, y: b.y, a, k: b.k ?? 1, to: slot(this.sim.p, b.i) }); }
  draw() { this.studio?.draw(this.sim); this.old.setAttribute("transform", pose({ ...this.sim.p.old, y: this.sim.p.old.y + (this.sim.low ?? 0) * this.sim.p.drop, a: this.sim.angle })); for (const [b, el] of this.els) { el.setAttribute("transform", pose(b, scale(b))); if (el.form !== b.form) { el.form = b.form; const [w, h, r] = sizes(this.sim.p.t, b), box = el.firstChild; for (const [k, v] of Object.entries({ x: -w / 2, y: -h / 2, width: w, height: h, rx: r })) box.setAttribute(k, f(v)); } const c = cls(b); if (el.getAttribute("class") !== c) el.setAttribute("class", c); if (b.l) el.children[1].setAttribute("transform", turn(b)); } }
  // 챙긴 것은 새 폰으로 올라가고, 되돌리면 다시 떨어진다.
  keep(id, on) {
    const b = this.sim?.tiles.find((x) => x.item.id === id); if (!b || b.item.s !== "gone") return;
    b.item.kept = on; if (!b.free) return;
    if (on && !b.in) { this.sim.take(b); if (this.calm) seat(this.sim, b); else this.fly(b); } else if (!on && b.in) { this.moves.delete(b); b.l = 0; b.air = 0; b.seat = 0; this.sim.give(b); }
    if (this.calm) { for (let i = 0; i < 400; i++) this.sim.tick(STEP); for (const x of this.sim.tiles) this.look(x, 1); this.draw(); } else this.run();
  }
  // 마우스로는 조각을 집어 던질 수 있다. 손가락은 화면을 넘기는 데 쓴다.
  grab(e) {
    if (e.pointerType !== "mouse" || this.calm) return; const el = e.target.closest?.("[data-t]"), b = el && this.sim.tiles.find((x) => x.item.id === el.dataset.t); if (!b || b.in || !b.free) return;
    e.preventDefault(); const at = (ev) => { const r = this.svg.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }, from = at(e); this.held = { b, x: b.x, y: b.y }; const dx = b.x - from.x, dy = b.y - from.y;
    const move = (ev) => { const p = at(ev); if (Math.hypot(p.x - from.x, p.y - from.y) > 5) this.dragged = true; if (this.held) { this.held.x = p.x + dx; this.held.y = p.y + dy; } this.run(); };
    const up = () => { this.held = null; removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); setTimeout(() => (this.dragged = false), 0); };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); this.run();
  }
  // 휴대폰을 기울인 만큼 옛 폰이 기울고, 떨어진 조각도 그쪽으로 쏠린다.
  hand() { this.load(this.state, { hold: 0 }); this.phase = "hand"; this.want = 0; this.told = false; this.sense = true; this.run(); }
  tilt(deg) { if (!this.sense) return; const d = Math.max(-60, Math.min(60, deg)); if (!this.told) this.want = POUR * Math.max(0, Math.min(1, (d - 6) / 30)); this.sim.lean(Math.sin((d * Math.PI) / 180) * 0.8, 1); }
  rest() { if (!this.sense) return; this.sense = null; this.sim.lean(0, 1); this.clock = 0; this.phase = this.sim.angle > 0.2 && this.sim.empty ? "back" : this.sim.empty ? "rest" : "pour"; this.run(); }
}
