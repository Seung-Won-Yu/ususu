import test from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises"; import { phoneOf } from "../scripts/build-data.mjs"; import * as V from "../src/view.js"; import { NOTICE } from "../src/notice.js";
const json = async (f) => JSON.parse(await readFile(new URL(`../data/${f}`, import.meta.url), "utf8")), gr = await json("genrank.json"), guide = await json("guide.json"), of = (name, slug = "") => phoneOf({ name, slug })?.id ?? null;
test("같은 폰을 다르게 적은 이름은 하나로 모은다", () => { assert.equal(of("삼성 갤럭시 A17 LTE"), "galaxy-a17"); assert.equal(of("Samsung Galaxy A17 5G"), "galaxy-a17"); assert.equal(of("갤럭시 S26+"), "galaxy-s26-plus"); assert.equal(of("갤럭시 S26"), "galaxy-s26"); assert.equal(of("iPhone 18 Pro Max"), "iphone-18-pro-max"); assert.equal(of("Xiaomi Poco M8 5G"), of("샤오미 포코 M8")); assert.equal(of("Galaxy Z Fold 8"), "galaxy-z-fold8"); assert.equal(of("갤럭시 점프3 128GB 공기계"), "galaxy-jump3"); });
test("모델을 알 수 없는 이름은 세지 않는다", () => { for (const n of ["삼성 갤럭시 A 시리즈", "쿠팡", "폴더2", "LG 폴더 2", "아이폰 18 프로 / 프로 맥스", "갤럭시", "KT", "화웨이 메이트 XT2"]) assert.equal(of(n), null, n); });
test("집계는 서로 맞는다", () => { for (const q of gr.questions) { assert.equal(q.cells.length, q.answers); assert.equal(new Set(q.cells).size, q.answers); } for (const p of gr.phones.filter((x) => x.best)) { const q = gr.questions.find((x) => x.slug === p.best.slug); assert.equal(p.best.n, q.phones[p.id]); assert.equal(p.best.hits.length, p.best.n); assert.ok(p.best.hits.every((c) => q.cells.includes(c))); assert.ok(p.best.n <= q.answers); if (p.talk === "no") { assert.equal(p.best.said.length, p.best.can); assert.ok(p.best.can <= p.best.read && p.best.read <= p.best.n); } } assert.equal(gr.questions.reduce((n, q) => n + q.answers, 0), gr.answers); });
test("답변 원문은 공개 파일에 남기지 않는다", async () => { const t = await readFile(new URL("../data/genrank.json", import.meta.url), "utf8"); assert.doesNotMatch(t, /response_text|citations/); assert.ok(t.length < 200000); });
test("카톡이 안 깔리는 폰과 대신할 폰은 답에서 빠져도 쪽이 남는다", () => { for (const id of ["galaxy-folder2", "style-folder2"]) assert.ok(gr.phones.some((p) => p.id === id)); });
const data = { first: gr.phones[0].id, ...gr, docs: guide.docs };
// 문장을 보는 시험은 이번 주에 어떤 답이 나왔든 같은 결과여야 한다. 그래서 폴더2와 A17의 편수를 정해 둔 사본으로 돌린다. 매주 갱신이 여기서 멈추면 안 된다.
const five = [0, 1, 2, 3, 4], at = five.map((w) => w * gr.ais.length), none = (n) => ({ of: n, n: 0, talk: 0, talkpics: 0, transit: 0, idcard: 0, bank: 0 }), ASK = gr.questions[0].slug;
const FIX = { "galaxy-folder2": { slug: ASK, n: 5, hits: at, care: none(5), read: 5, can: 5, said: at, run: { n: 5, till: gr.weeks[0], from: gr.weeks[4] }, lines: five.map((w) => ({ week: gr.weeks[w], ai: gr.ais[0], quote: "카카오톡도 <지원>" })) }, "galaxy-a17": { slug: ASK, n: 5, hits: at, care: none(5) } };
const six = ["galaxy-a17", "galaxy-folder2", "style-folder2", ...gr.phones.map((p) => p.id).filter((id) => !/a17|folder2/.test(id))].slice(0, 6), fixed = { ...data, phones: [...gr.phones.filter((p) => p.id !== "galaxy-a17"), { id: "galaxy-a17", ko: "갤럭시 A17", kind: "galaxy", os: 15, entity: "samsung-galaxy-a17", answers: 5, q: { [ASK]: 5 } }].map((p) => (FIX[p.id] ? { ...p, best: FIX[p.id] } : p)), questions: gr.questions.map((q, i) => (i ? q : { ...q, now: Object.fromEntries(six.map((id, n) => [id, 6 - n])), prev: { "galaxy-a17": 3 } })) };
const withBest = (id, best) => ({ ...fixed, phones: fixed.phones.map((p) => (p.id === id ? { ...p, best: best && { ...p.best, ...best } } : p)) });
test("고를 수 있는 모든 폰과 옛 폰에서 화면이 빈칸 없이 그려진다", () => { for (const f of V.FROMS) for (const p of gr.phones.filter((x) => x.kind !== "button")) { const S = V.state(data, f.id, p.id), t = V.listHtml(S) + V.proofHtml(S) + V.others(S, "") + V.leadHtml(S) + V.h1(S); assert.doesNotMatch(t, /undefined|NaN|null|\[object/, `${f.id} ${p.id}`); } });
test("이번 주 답에 나오지 않은 폰도 화면이 그려진다", () => { const gone = { ...data, phones: data.phones.map((p) => (p.id === "galaxy-folder2" ? { ...p, best: null, q: {} } : p)) }, S = V.state(gone, "galaxy", "galaxy-folder2"), t = V.listHtml(S) + V.proofHtml(S) + V.others(S, "") + V.leadHtml(S) + V.sourceHtml(S); assert.doesNotMatch(t, /undefined|NaN|null/); assert.match(t, /권하지 않은 폰입니다/); assert.match(t, /찾지 못했습니다/); });
test("없는 폰이나 확인하지 못한 버튼폰을 주소에 넣으면 첫 폰을 보여 준다", () => { assert.equal(V.state(data, "x", "x").phone.id, data.first); assert.equal(V.state(data, "x", "lg-wine").phone.id, data.first); });
test("폴더2에서 카톡 대화를 챙기지 않으면 모두 챙겼다고 하지 않는다", () => {
  const show = (...done) => V.listHtml(V.state(data, "galaxy", "galaxy-folder2", done)); assert.match(show("talkpics", "transit", "bank"), /4가지 중 1가지 남음/); assert.match(show("talk", "talkpics", "transit", "bank"), /모두 챙겼습니다/);
  const ids = [...show().matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length);
});
test("받는 날보다 먼저 지워질 백업이면 날짜 안내가 다시 백업하라고 말한다", () => { const S = V.state(fixed, "iphone", "galaxy-a17", ["talk"]); assert.match(V.dayHtml(S, "2027-01-20", "2026-12-29", "2026-12-29"), /1월 19일\(화\) 밤에 다시 백업하고/); assert.match(V.dayHtml(S, "2027-01-02", "2026-12-29", "2026-12-29"), /1월 12일\(화\)<\/b>까지만/); assert.match(V.dayHtml(V.state(fixed, "galaxy", "galaxy-a17"), "2027-01-02", "2026-12-29", ""), /1월 15일\(금\)/); });
const plain = (h) => h.replaceAll('<span class="sr"> (새 창)</span>', "").replace(/<svg.*?<\/svg>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
test("챙기라고 한 답은 답 한 편에 종이 한 장으로 센 그대로 그리고, 안 읽은 답은 전체 편수에서 뺀다", () => {
  const html = V.careHtml(data), text = plain(html), { care } = data; assert.equal(html.match(/<i[ >]/g).length, data.answers); assert.equal((html.match(/<i class="on">/g) ?? []).length, care.n); assert.equal(care.at.length, care.n); assert.ok(care.of <= data.answers);
  assert.ok(text.includes(`답 ${care.of}편을 모두 찾아봤습니다`)); const pay = data.questions.reduce((n, q) => n + q.said.pay, 0); if (pay && !care.transit) assert.ok(text.includes(`삼성페이를 말한 답은 ${pay}편인데`)); assert.doesNotMatch(plain(V.careHtml({ ...data, care: { ...care, transit: 1 } })), /삼성페이/); assert.doesNotMatch(plain(V.careHtml({ ...data, care: { ...care, of: data.answers } })), /아직 읽지 않은/); assert.match(plain(V.careHtml({ ...data, care: { ...care, of: data.answers - 2 } })), /아직 읽지 않은 2편은 뺐습니다/);
  assert.match(plain(V.careHtml({ ...data, care: { ...care, n: 0, at: [], one: undefined } })), /한 편도 없었습니다/); assert.match(plain(V.careHtml({ ...data, care: { ...care, n: 3, at: [1, 2, 3], one: undefined } })), /3편입니다/);
});
test("떨어지는 것마다 그 폰을 권한 답 가운데 몇 편이 말했는지 옆에 적는다", () => {
  const S = V.state(fixed, "galaxy", "galaxy-folder2"), t = plain(V.listHtml(S)), b = S.phone.best; assert.ok(t.includes(`이 폰을 권한 AI 답 ${b.read}편 중 ${b.can}편은 된다고 함`)); assert.ok(t.includes(`이 폰을 권한 AI 답 ${b.care.of}편 중 ${b.care.transit}편이 말함`));
  assert.match(plain(V.listHtml(V.state(data, "galaxy", "any-android"))), /효도폰을 추천한 AI 답 \d+편 중/);
});
test("주마다 센 편수를 더하면 폰과 브랜드의 전체 편수와 같다", () => {
  const live = gr.weekly.filter((w) => gr.weeks.includes(w.week)); assert.deepEqual(live.map((w) => w.week), gr.weeks); assert.equal(live.reduce((n, w) => n + w.answers, 0), gr.answers); assert.equal(live.reduce((n, w) => n + w.care, 0), gr.care.n);
  for (const p of gr.phones) assert.equal(live.reduce((n, w) => n + (w.phones[p.id] ?? 0), 0), p.answers, p.id);
  for (const b of gr.brands) { assert.equal(b.week.length, gr.weeks.length); assert.equal(b.week.reduce((n, x) => n + x, 0), b.answers); const own = gr.phones.filter((p) => V.brandOf(p)?.id === b.id); assert.ok(b.answers >= Math.max(...own.map((p) => p.answers)) && b.answers <= own.reduce((n, p) => n + p.answers, 0), b.id); }
});
test("폴더2의 연속 주는 주마다 적은 것과 같다", () => { const run = gr.phones.find((p) => p.id === "galaxy-folder2").best?.run; if (!run?.n) return; const on = gr.weekly.filter((w) => w.week <= run.till && w.week >= run.from); assert.equal(on.length, run.n); assert.ok(on.every((w) => w.can["galaxy-folder2"]?.length)); });
test("두 주를 견주면 새로 나온 폰, 빠진 폰, 늘고 준 폰이 한 번씩만 나온다", () => {
  const d = { phones: ["a", "b", "c", "d", "e"].map((id) => ({ id })) }, c = V.changes({ phones: { a: 2, b: 3, c: 1, d: 4 } }, { phones: { b: 1, c: 2, d: 4, e: 1 } }, d), ids = (k) => c[k].map((x) => x.p.id).join(); assert.deepEqual(["fresh", "gone", "up", "down", "same"].map(ids), ["a", "e", "b", "c", "d"]);
});
test("주소의 폰을 모르면 모른다고 표시하고, 종류만 골라도 화면이 그려진다", () => {
  assert.ok(V.state(data, "galaxy", "nope").miss); assert.ok(!V.state(fixed, "galaxy", "galaxy-a17").miss); assert.match(NOTICE.none("갤럭시 Q9", data), /“갤럭시 Q9”를 찾지 못했습니다/); assert.match(NOTICE.none("<b>x", data), /&lt;b&gt;x/);
  for (const f of V.FROMS) for (const p of V.ANY) { const S = V.state(data, f.id, p.id); assert.ok(!S.miss, p.id); assert.doesNotMatch(V.listHtml(S) + V.proofHtml(S) + V.others(S, "") + V.leadHtml(S) + V.h1(S), /undefined|NaN|null|\[object/, `${f.id} ${p.id}`); }
});
test("다시 온 사람에게는 받는 날, 새로 나온 주, 남은 것 가운데 하나를 먼저 말한다", () => {
  const S = V.state(fixed, "galaxy", "galaxy-folder2"), say = (o) => plain(V.backHtml(S, { was: gr.weeks[0], day: "", today: V.plus(gr.weeks[0], 2), rel: "", ...o }));
  assert.match(say({}), /지난번에 고른 갤럭시 폴더2 챙길 것 4가지, 새 답은/); assert.match(say({ was: gr.weeks[1] }), /주의 답이 새로 나왔습니다 .*권한 답 \d+편 → \d+편/); assert.match(say({ was: "2020-01-05" }), /지난번에는/); assert.match(say({ day: V.plus(gr.weeks[0], 5) }), /받는 날까지 3일/); assert.match(say({ day: V.plus(gr.weeks[0], 2) }), /오늘 새 폰을 받습니다/);
});
test("새 폰을 받는 날이 되면 전날 밤이 아니라 지금 할 일을 말한다", () => {
  const i = V.state(fixed, "iphone", "galaxy-a17"), g = V.state(fixed, "galaxy", "galaxy-a17"), f = V.state(data, "galaxy", "galaxy-folder2");
  assert.match(V.dayHtml(i, "2026-12-29", "2026-12-29", ""), /아직 백업 전이면.*로그인하기 전에 지금 옛 폰에서 백업하세요.*전날 밤에 백업했으면.*지웠다 다시 깔면/); assert.doesNotMatch(V.dayHtml(i, "2026-12-30", "2026-12-29", ""), /지금 옛 폰에서/);
  assert.match(V.dayHtml(g, "2026-12-29", "2026-12-29", ""), /보이는지 확인하세요.*되살릴 수 있습니다/); assert.match(V.dayHtml(g, "2026-12-01", "2026-12-29", ""), /12월 14일\(월\)까지였습니다/); assert.doesNotMatch(V.dayHtml(g, "2026-12-01", "2026-12-29", ""), /되살릴 수 있습니다/); assert.doesNotMatch(V.dayHtml(f, "2026-12-29", "2026-12-29", ""), /되살릴/); assert.match(V.dayHtml(i, "2026-12-01", "2026-12-29", ""), /백업했다면 카톡은 12월 14일\(월\)까지였습니다/);
});
test("백업한 날은 체크했을 때만 보이고 오늘보다 늦게 고를 수 없다", () => {
  const S = V.state(fixed, "iphone", "galaxy-a17", ["talk"]); S.backed = "2026-12-20"; assert.match(V.listHtml(S, "2026-12-29"), /<p class="backed"><label>백업한 날 <input type="date" name="backed" max="2026-12-29" value="2026-12-20">/);
  assert.match(V.listHtml(V.state(fixed, "iphone", "galaxy-a17"), "2026-12-29"), /class="backed" hidden/); assert.doesNotMatch(V.listHtml(V.state(data, "iphone", "galaxy-folder2"), "2026-12-29"), /name="backed"/);
});
test("새 주를 이틀 넘게 못 받았으면 숫자가 묵었다고 알린다", () => { const S = V.state(fixed, "galaxy", "galaxy-a17"); assert.doesNotMatch(V.sourceHtml(S, V.plus(gr.weeks[0], 9)), /새로 세지 못해/); assert.match(V.sourceHtml(S, V.plus(gr.weeks[0], 10)), /새로 세지 못해/); assert.doesNotMatch(V.sourceHtml(S), /새로 세지 못해/); });
test("직접 물어본 기록은 지금 권하는 질문의 것이고, 화면에 적은 수와 같다", async () => {
  const asked = await json("asked.json"), set = (id) => asked.sets.find((s) => s.id === id), n = (id, ...res) => set(id).answers.filter((t) => res.every((r) => r.test(t))).length, three = [/교통카드|티머니/, /신분증/, /인증서/], term = /14일|2주/;
  assert.equal(set("ours").question, V.question({ id: "galaxy" })); assert.equal(set("plain").question, gr.questions[0].text); for (const s of asked.sets) assert.equal(s.answers.length, 8);
  assert.equal(n("plain", ...three), 0); assert.equal(n("ours", ...three), 8); assert.equal(n("ours", term), 0); assert.equal(n("deadline", term), 0); assert.equal(n("ours", /(구글|Google) ?드라이브/), 3);
});
test("편수를 누르면 그 폰의 GenRank.com 페이지로 간다", () => {
  const S = { ...V.state(fixed, "galaxy", "galaxy-folder2"), rel: "" }, h = V.others(S, ""); assert.ok(h.includes(V.brandUrl("samsung-galaxy-a17"))); assert.ok(plain(h).includes(`${V.agoOf(gr.weeks[0], gr.weeks[1])} 3편`)); assert.doesNotMatch(h, /<span class="cnt"/); assert.equal(h.match(/<a class="cnt"/g).length, 6);
});
test("된다고 한 답은 원문에 적은 말을 한 줄씩 옮기고, 몇 편을 무엇에서 셌는지 함께 적는다", () => {
  const h = V.proofHtml(V.state(fixed, "galaxy", "galaxy-folder2")); assert.equal(h.match(/<li><q>카카오톡도 &lt;지원&gt;<\/q>/g).length, 5); assert.match(h, /나머지 1편 보기/); assert.match(plain(h), /5편은 이렇게 적었습니다/); assert.match(plain(h), /5주째 나옵니다/);
  const a = { ...V.state(fixed, "galaxy", "galaxy-a17") }; assert.match(plain(V.leadHtml(a)), /이 폰을 권한 AI 답 5편 가운데/); assert.match(plain(V.sourceHtml(a)), /효도폰.*답 \d+편/); assert.match(plain(V.proofHtml({ ...a, phone: { ...a.phone, all: 9 } })), /다른 질문까지 합치면 답 \d+편 중 9편/);
  for (const p of gr.phones) for (const l of p.best?.lines ?? []) assert.ok(l.quote.length <= 40, l.quote);
});
test("아직 읽지 않은 답이 섞이면 읽은 편수로만 말하고, 하나도 읽지 않았으면 말하지 않는다", () => {
  const say = (of) => plain(V.leadHtml(V.state(withBest("galaxy-a17", { care: none(of) }), "galaxy", "galaxy-a17"))); assert.match(say(5), /AI 답 5편 가운데 이 3가지를 챙기라고 한 답은 없었습니다/); assert.match(say(3), /원문을 읽은 3편 가운데 이 3가지를/); assert.doesNotMatch(say(0), /없었습니다/); assert.match(plain(V.leadHtml(V.state(withBest("galaxy-a17", { care: { ...none(5), talk: 1 } }), "iphone", "galaxy-a17"))), /AI 답 5편 가운데 5가지 중 4가지는 챙기라고 한 답이 없었습니다/); assert.match(say(0), /효도폰을 물은 AI 답 \d+편 중 5편이 이 폰을 권했습니다/);
  assert.match(plain(V.listHtml(V.state(withBest("galaxy-a17", { care: none(3) }), "galaxy", "galaxy-a17"))), /이 폰을 권한 AI 답 가운데 읽은 3편 중/);
});
test("폴더2가 이번 주 답에 없거나 측정을 한 주 건너뛰어도 거짓 문장이 없다", () => {
  const S = V.state(withBest("galaxy-folder2", { run: { n: 0 } }), "galaxy", "galaxy-folder2"); assert.doesNotMatch(plain(V.leadHtml(S) + V.proofHtml(S)), /주째|주 연속|내리/); assert.equal(V.agoOf("2027-01-10", "2027-01-03"), "지난주"); assert.equal(V.agoOf("2027-01-10", "2026-12-27"), "12월 27일 주");
  assert.match(V.backHtml(S, { lost: true, day: "", today: "2026-12-29", rel: "" }), /요즘 답에 없습니다/);
});
