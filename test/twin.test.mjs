// 두 화면 맞대기: 위 화면에서 사라진 조각이 같은 때에 아래 휴대폰에서 이어지는지, QR 코드가 규격대로인지 본다.
import test from "node:test"; import assert from "node:assert/strict";
import { CYCLE, DROP, LAST, above, align, beat, below, count, cross, release } from "../src/twin.js"; import { qr, qrSvg } from "../src/qr.js"; import { device, fromOf, talkOn } from "../src/device.js";
const ALL = [...Array(8).keys()], SEAT = { x: 1.5, y: 7 }, MID = 2.3;
const hints = (platform, platformVersion, model) => ({ userAgent: "", userAgentData: { getHighEntropyValues: async () => ({ platform, platformVersion, model }) } });

test("위 화면 끝을 지난 조각이 0.1초 안에 아래 휴대폰 위쪽에서 나타난다", () => {
  for (const i of ALL) {
    assert.ok(Math.abs(above(i, cross(i), true).y - DROP) < 1e-6, `${i}번은 cross에서 위 화면 아래 끝에 있다`);
    const b = below(i, cross(i) + 0.1, true, SEAT, MID); assert.ok(b.y > 0 && b.y < 1.2, `${i}번 y=${b.y}`);
    assert.ok(i === 0 || cross(i) > cross(i - 1), "차례대로 떨어진다"); assert.ok(cross(i) > release(i));
  }
});
test("따라오는 것은 제자리에 앉고, 안 따라오는 것은 화면 끝에서 튕겨 나간다", () => {
  for (const i of ALL) {
    const seat = below(i, LAST + 2, true, SEAT, MID); assert.deepEqual([seat.x, seat.y, seat.a, seat.hit], [SEAT.x, SEAT.y, 0, true]);
    assert.deepEqual(below(i, LAST + 2, false, SEAT, MID), { hit: true, off: true });
    let deepest = 0; for (let t = 0; t < 2; t += 0.01) { const b = below(i, cross(i) + t, false, SEAT, MID); if (b && !b.off) deepest = Math.max(deepest, b.y); } assert.ok(deepest < 1.2, `${i}번이 ${deepest}까지 들어왔다`);
  }
});
test("안 따라오는 것만 옛 폰을 떠나며 노래지고, 아래 휴대폰에도 노란 채로 닿는다", () => {
  for (const i of ALL) { assert.equal(above(i, release(i) + 0.3, false).tone, 1); assert.equal(above(i, release(i) + 0.3, true).tone, 0); assert.equal(below(i, cross(i) + 0.08, false, SEAT, MID).tone, 1); assert.equal(below(i, cross(i) + 0.08, true, SEAT, MID).tone, 0); }
});
test("시계가 어긋난 휴대폰은 첫 조각이 떨어질 때 누르면 0.2초 안으로 맞는다", () => {
  for (const wrong of [-4200, -900, 0, 700, 3100]) { const real = 1.8e12 + (cross(0) + 0.2) * 1000, off = align(real + wrong), T = beat(real + wrong, off); assert.ok(Math.abs(T - cross(0) - 0.2) < 0.01, `${wrong}ms → ${T}`); }
  assert.deepEqual([count(CYCLE - 2.5), count(CYCLE - 1.5), count(CYCLE - 0.5), count(2)], [3, 2, 1, 0]);
});
test("QR 코드는 규격의 크기와 찾기 무늬를 갖고, 너무 긴 주소는 거절한다", () => {
  for (const [text, size] of [["https://a.kr", 21], ["https://seung-won-yu.github.io/ususu/catch/?from=galaxy&to=galaxy-folder2", 37]]) {
    const m = qr(text); assert.equal(m.length, size); assert.ok(m.every((r) => r.length === size));
    for (const [y, x] of [[0, 0], [0, size - 7], [size - 7, 0]]) assert.deepEqual([...Array(7).keys()].map((k) => +!!m[y + k][x + 3]).join(""), "1011101");
    assert.ok([...Array(size - 16).keys()].every((k) => !!m[6][8 + k] === (k % 2 === 0)), "시간 무늬");
  }
  assert.match(qrSvg("https://a.kr", "설명"), /^<svg class="qr"[^>]*aria-label="설명"/); assert.throws(() => qr("가".repeat(200)));
});
test("손에 든 휴대폰의 버전으로 카톡이 깔리는지 말하고, 모르면 말하지 않는다", async () => {
  const s24 = await device(hints("Android", "16.0.0", "SM-S921N")), note = await device(hints("Android", "8.0.0", "SM-N950N")), pixel = await device(hints("Android", "15.0.0", "Pixel 9"));
  assert.match(talkOn(s24), /안드로이드 16이라 카카오톡이 깔립니다/); assert.match(talkOn(note), /8이라 카카오톡이 안 깔립니다/); assert.match(talkOn(pixel), /15라 /); assert.deepEqual([fromOf(s24), fromOf(note), fromOf(pixel)], ["galaxy", "oldgalaxy", "android"]);
  assert.equal(await device(hints("macOS", "15.0.0", "")), null); assert.equal(await device({ userAgent: "Firefox" }), null); assert.equal(talkOn(null), "");
  const ip = await device({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X)" }); assert.equal(fromOf(ip), "iphone"); assert.equal(talkOn(ip), "");
});
