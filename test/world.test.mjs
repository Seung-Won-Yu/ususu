import test from "node:test"; import assert from "node:assert/strict";
import { World, box, touch } from "../src/world.js"; import { Hunt, Pour, STEP, plan, settled, swing } from "../src/pour.js";
const IDS = ["contacts", "photos", "sms", "talk", "talkpics", "transit", "idcard", "bank"];
const items = (stay) => ["연락처", "사진", "문자", "카톡 대화", "카톡 사진", "교통카드", "신분증", "인증서"].map((label, i) => ({ id: IDS[i], label, kept: stay.includes(i) }));
const SIZES = [[350, 410], [335, 400], [280, 380], [640, 620], [760, 700], [520, 480]];

test("떨어져 있으면 접점이 없고, 겹치면 접점이 둘이다", () => {
  assert.equal(touch(box(0, 0, 10, 10), box(30, 0, 10, 10)).length, 0);
  const c = touch(box(0, 0, 10, 10), box(0, 9, 10, 10));
  assert.equal(c.length, 2); assert.ok(c.every((x) => Math.abs(x.ny - 1) < 1e-9 && x.gap < 0));
});
test("쌓은 조각은 멈추고 바닥 아래로 꺼지지 않는다", () => {
  const w = new World(); w.add(box(0, 100, 400, 40)); const s = [0, 1, 2, 3].map((i) => w.add(box(i * 2, 50 - i * 42, 40, 40, { mass: 1 })));
  for (let i = 0; i < 480; i++) w.step(1 / 120);
  assert.ok(w.still()); for (const b of s) assert.ok(b.y < 62, `${b.y}`);
});
for (const [W, H] of SIZES) for (const flip of [false, true]) for (const stay of [[0, 1, 2], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6, 7]]) test(`${W}x${H} ${flip ? "폴더폰" : "바 모양"} 남는 것 ${stay.length}개: 옛 폰이 비고, 조각은 화면 안에 쌓인다`, () => {
  const p = plan(W, H, flip), s = settled(p, items(stay));
  assert.equal(s.tiles.filter((b) => b.in).length, stay.length);
  for (const b of s.left) { assert.ok(b.free, `${b.item.label}이 옛 폰에 남음`); assert.ok(b.hit, `${b.item.label}이 떨어지지 않음`); assert.ok(b.x > 0 && b.x < W && b.y > 0 && b.y < H, `${b.item.label} ${b.x.toFixed()} ${b.y.toFixed()}`); assert.ok(Number.isFinite(b.a)); }
  assert.ok(s.world.still(0.2), "멈추지 않음");
});
test("조각끼리 깊이 겹치지 않는다", () => { const s = settled(plan(350, 410), items([0, 1, 2])); for (const a of s.left) for (const b of s.left) if (a !== b) for (const c of touch(a, b)) assert.ok(c.gap > -4, `${c.gap}`); });
test("기울이면 쌓인 조각이 그쪽으로 쏠린다", () => { const s = settled(plan(350, 410), items([0, 1, 2])), x0 = s.left.reduce((n, b) => n + b.x, 0); s.lean(-0.7, 0.7); for (let i = 0; i < 240; i++) s.tick(1 / 120, s.angle); assert.ok(s.left.reduce((n, b) => n + b.x, 0) < x0 + 1); assert.ok(s.left.every((b) => b.x > 0)); });
test("작은 휴대폰 화면에서도 조각이 모두 착지한 것으로 끝난다", async () => {
  const { FROMS, follow } = await import("../src/rules.js"); const phones = [{ ko: "폴더", kind: "galaxy", flip: 1, os: 6 }, { ko: "갤럭시", kind: "galaxy", os: 16 }, { ko: "아이폰", kind: "iphone" }];
  for (const [W, H] of [[296, 206], [320, 256], [350, 261], [350, 328], [390, 372]]) for (const p of phones) for (const f of FROMS) { const s = settled(plan(W, H, p.flip), follow(f.id, p).map((i) => ({ ...i, kept: i.s === "stay" }))); for (const b of s.left) assert.ok(b.free && b.hit && b.x > 0 && b.x < W && b.y < H, `${W}x${H} ${f.id} ${p.ko} ${b.item.id}`); }
});
test("미리 쏟아 본 것과 화면에서 쏟는 것이 똑같다", () => {
  const p = plan(390, 332), it = items([0, 1, 2]), seen = settled(p, it, 19), live = new Pour(p, it); live.shake(19);
  for (let i = 0; i < 1400; i++) { live.tick(STEP, swing(i)); if (i > 300 && live.empty && live.world.still()) break; }
  assert.deepEqual(live.left.map((b) => [b.x, b.y, b.a]), seen.left.map((b) => [b.x, b.y, b.a]));
});
test("고른 쏟기는 처음 것보다 읽기 어렵지 않다", () => { for (const [W, H] of [[360, 300], [390, 332], [820, 600]]) { const p = plan(W, H, true), it = items([0, 1, 2]), h = new Hunt(p, it); h.next(); const first = h.mess; h.all(12); assert.ok(h.mess <= first); assert.equal(h.best.mess, h.mess); assert.ok(h.best.left.every((b) => b.item.id !== "talk" || Math.cos(b.a) > 0.5)); } });
