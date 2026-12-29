import test from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises"; import { phoneOf } from "../scripts/build-data.mjs"; import * as V from "../src/view.js";
const json = async (f) => JSON.parse(await readFile(new URL(`../data/${f}`, import.meta.url), "utf8")), gr = await json("genrank.json"), guide = await json("guide.json"), of = (name, slug = "") => phoneOf({ name, slug })?.id ?? null;
test("같은 폰을 다르게 적은 이름은 하나로 모은다", () => { assert.equal(of("삼성 갤럭시 A17 LTE"), "galaxy-a17"); assert.equal(of("Samsung Galaxy A17 5G"), "galaxy-a17"); assert.equal(of("갤럭시 S26+"), "galaxy-s26-plus"); assert.equal(of("갤럭시 S26"), "galaxy-s26"); assert.equal(of("iPhone 18 Pro Max"), "iphone-18-pro-max"); assert.equal(of("Xiaomi Poco M8 5G"), of("샤오미 포코 M8")); assert.equal(of("Galaxy Z Fold 8"), "galaxy-z-fold8"); assert.equal(of("갤럭시 점프3 128GB 공기계"), "galaxy-jump3"); });
test("모델을 알 수 없는 이름은 세지 않는다", () => { for (const n of ["삼성 갤럭시 A 시리즈", "쿠팡", "폴더2", "LG 폴더 2", "아이폰 18 프로 / 프로 맥스", "갤럭시", "KT", "화웨이 메이트 XT2"]) assert.equal(of(n), null, n); });
test("집계는 서로 맞는다", () => { for (const q of gr.questions) { assert.equal(q.cells.length, q.answers); assert.equal(new Set(q.cells).size, q.answers); } for (const p of gr.phones.filter((x) => x.best)) { const q = gr.questions.find((x) => x.slug === p.best.slug); assert.equal(p.best.n, q.phones[p.id]); assert.equal(p.best.hits.length, p.best.n); assert.ok(p.best.hits.every((c) => q.cells.includes(c))); assert.ok(p.best.n <= q.answers); if (p.talk === "no") { assert.equal(p.best.said.length, p.best.can); assert.ok(p.best.can <= p.best.read && p.best.read <= p.best.n); } } assert.equal(gr.questions.reduce((n, q) => n + q.answers, 0), gr.answers); });
test("답변 원문은 공개 파일에 남기지 않는다", async () => { const t = await readFile(new URL("../data/genrank.json", import.meta.url), "utf8"); assert.doesNotMatch(t, /response_text|citations/); assert.ok(t.length < 200000); });
test("카톡이 안 깔리는 폰과 대신할 폰은 답에서 빠져도 쪽이 남는다", () => { for (const id of ["galaxy-folder2", "style-folder2"]) assert.ok(gr.phones.some((p) => p.id === id)); });
const data = { first: gr.phones[0].id, ...gr, docs: guide.docs };
test("고를 수 있는 모든 폰과 옛 폰에서 화면이 빈칸 없이 그려진다", () => { for (const f of V.FROMS) for (const p of gr.phones.filter((x) => x.kind !== "button")) { const S = V.state(data, f.id, p.id), t = V.listHtml(S) + V.proofHtml(S) + V.others(S, "") + V.leadHtml(S) + V.h1(S); assert.doesNotMatch(t, /undefined|NaN|null|\[object/, `${f.id} ${p.id}`); } });
test("이번 주 답에 나오지 않은 폰도 화면이 그려진다", () => { const gone = { ...data, phones: data.phones.map((p) => (p.id === "galaxy-folder2" ? { ...p, best: null, q: {} } : p)) }, S = V.state(gone, "galaxy", "galaxy-folder2"), t = V.listHtml(S) + V.proofHtml(S) + V.others(S, "") + V.leadHtml(S) + V.sourceHtml(S); assert.doesNotMatch(t, /undefined|NaN|null/); assert.match(t, /권하지 않은 폰입니다/); assert.match(t, /찾지 못했습니다/); });
test("없는 폰이나 확인하지 못한 버튼폰을 주소에 넣으면 첫 폰을 보여 준다", () => { assert.equal(V.state(data, "x", "x").phone.id, data.first); assert.equal(V.state(data, "x", "lg-wine").phone.id, data.first); });
test("폴더2에서 카톡 대화를 챙기지 않으면 모두 챙겼다고 하지 않는다", () => {
  const show = (...done) => V.listHtml(V.state(data, "galaxy", "galaxy-folder2", done)); assert.match(show("talkpics", "transit", "bank"), /4가지 중 1가지 남음/); assert.match(show("talk", "talkpics", "transit", "bank"), /모두 챙겼습니다/);
  const ids = [...show().matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length);
});
test("받는 날보다 먼저 지워질 백업이면 날짜 안내가 다시 백업하라고 말한다", () => { const S = V.state(data, "iphone", "galaxy-a17", ["talk"]); assert.match(V.dayHtml(S, "2027-01-20", "2026-12-29", "2026-12-29"), /1월 19일\(화\) 밤에 다시 백업하고/); assert.match(V.dayHtml(S, "2027-01-02", "2026-12-29", "2026-12-29"), /1월 12일\(화\)<\/b>까지만/); assert.match(V.dayHtml(V.state(data, "galaxy", "galaxy-a17"), "2027-01-02", "2026-12-29", ""), /1월 15일\(금\)/); });
test("AI가 말하지 않은 것은 센 그대로 보여 주고, 원문을 읽지 않은 답이 있으면 전체 편수처럼 말하지 않는다", () => {
  const plain = (h) => h.replace(/<svg.*?<\/svg>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "), html = plain(V.omitHtml(data));
  assert.match(html, /교통카드, 신분증, 인증서를 말한 AI 답 0 편 효도폰을 추천한 답 24편을 모두 찾아봤습니다\. 카톡은 23편이 말했습니다/); assert.equal((V.omitHtml(data).match(/<li>/g) ?? []).length, 24); assert.equal((V.omitHtml(data).match(/class="on"/g) ?? []).length, 23); assert.match(html, /휴대폰 답 120편 어디에도/); assert.match(plain(V.omitHtml({ ...data, moved: { n: 0, of: 118 } })), /원문을 읽은 휴대폰 답 118편/);
  assert.doesNotMatch(plain(V.omitHtml({ ...data, moved: { n: 1, of: 120 } })), /옮기는 법은/);
  const some = plain(V.omitHtml({ ...data, questions: [{ ...data.questions[0], said: { talk: 23, transit: 3, idcard: 1, bank: 4 } }, ...data.questions.slice(1)] })); assert.match(some, /신분증을 말한 AI 답 1 편/); assert.match(some, /카톡은 23편, 교통카드는 3편, 인증서는 4편이 말했습니다/);
  const all = { talk: 24, transit: 24, idcard: 24, bank: 24 }; assert.equal(V.omitHtml({ ...data, questions: [{ ...data.questions[0], said: all }, ...data.questions.slice(1)] }), "");
});
test("새 폰을 받는 날이 되면 전날 밤이 아니라 지금 할 일을 말한다", () => {
  const i = V.state(data, "iphone", "galaxy-a17"), g = V.state(data, "galaxy", "galaxy-a17"), f = V.state(data, "galaxy", "galaxy-folder2");
  assert.match(V.dayHtml(i, "2026-12-29", "2026-12-29", ""), /아직 백업 전이면.*로그인하기 전에 지금 옛 폰에서 백업하세요.*전날 밤에 백업했으면.*지웠다 다시 깔면/); assert.doesNotMatch(V.dayHtml(i, "2026-12-30", "2026-12-29", ""), /지금 옛 폰에서/);
  assert.match(V.dayHtml(g, "2026-12-29", "2026-12-29", ""), /보이는지 확인하세요.*되살릴 수 있습니다/); assert.match(V.dayHtml(g, "2026-12-01", "2026-12-29", ""), /12월 14일\(월\)까지였습니다/); assert.doesNotMatch(V.dayHtml(g, "2026-12-01", "2026-12-29", ""), /되살릴 수 있습니다/); assert.doesNotMatch(V.dayHtml(f, "2026-12-29", "2026-12-29", ""), /되살릴/); assert.match(V.dayHtml(i, "2026-12-01", "2026-12-29", ""), /백업했다면 카톡은 12월 14일\(월\)까지였습니다/);
});
test("백업한 날은 체크했을 때만 보이고 오늘보다 늦게 고를 수 없다", () => {
  const S = V.state(data, "iphone", "galaxy-a17", ["talk"]); S.backed = "2026-12-20"; assert.match(V.listHtml(S, "2026-12-29"), /<p class="backed"><label>백업한 날 <input type="date" name="backed" max="2026-12-29" value="2026-12-20">/);
  assert.match(V.listHtml(V.state(data, "iphone", "galaxy-a17"), "2026-12-29"), /class="backed" hidden/); assert.doesNotMatch(V.listHtml(V.state(data, "iphone", "galaxy-folder2"), "2026-12-29"), /name="backed"/);
});
test("새 주를 이틀 넘게 못 받았으면 숫자가 묵었다고 알린다", () => { const S = V.state(data, "galaxy", "galaxy-a17"); assert.doesNotMatch(V.sourceHtml(S, "2027-01-05"), /새로 세지 못해/); assert.match(V.sourceHtml(S, "2027-01-06"), /새로 세지 못해/); assert.doesNotMatch(V.sourceHtml(S), /새로 세지 못해/); });
test("직접 물어본 기록은 지금 권하는 질문의 것이고, 화면에 적은 수와 같다", async () => {
  const asked = await json("asked.json"), set = (id) => asked.sets.find((s) => s.id === id), n = (id, ...res) => set(id).answers.filter((t) => res.every((r) => r.test(t))).length, three = [/교통카드|티머니/, /신분증/, /인증서/], term = /14일|2주/;
  assert.equal(set("ours").question, V.question({ id: "galaxy" })); assert.equal(set("plain").question, gr.questions[0].text); for (const s of asked.sets) assert.equal(s.answers.length, 8);
  assert.equal(n("plain", ...three), 0); assert.equal(n("ours", ...three), 8); assert.equal(n("ours", term), 0); assert.equal(n("deadline", term), 0); assert.equal(n("ours", /(구글|Google) ?드라이브/), 3);
});
test("편수를 누르면 그 폰의 GenRank.com 페이지로 간다", () => {
  const S = { ...V.state(gr, "galaxy", "galaxy-folder2"), rel: "" }, h = V.others(S, ""), a17 = gr.phones.find((p) => p.id === "galaxy-a17"); assert.ok(h.includes(V.brandUrl(a17.entity))); assert.doesNotMatch(h, /<span class="cnt"/); assert.equal(h.match(/<a class="cnt"/g).length, 6);
});
