import test from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises";
import * as R from "../src/rules.js";
const guide = JSON.parse(await readFile(new URL("../data/guide.json", import.meta.url), "utf8"));
const P = { folder2: { id: "galaxy-folder2", ko: "갤럭시 폴더2", kind: "galaxy", os: 6, since: "2017년 6월", best: { text: "효도폰 추천해 줘", answers: 24, n: 7, read: 7, can: 6 } }, a17: { id: "galaxy-a17", ko: "갤럭시 A17", kind: "galaxy", best: { text: "뭐가 좋아?", answers: 24, n: 14 } }, i17: { id: "iphone-17e", ko: "아이폰 17e", kind: "iphone" }, style: { id: "style-folder2", ko: "스타일폴더2", kind: "android", os: 14 } };
const s = (from, p) => Object.fromEntries(R.follow(from, p).map((i) => [i.id, i.s])), n = (from, p) => R.falls(R.follow(from, p)).length;

test("조사는 받침과 숫자 읽는 소리를 따른다", () => { assert.equal(R.to("갤럭시 폴더2"), "갤럭시 폴더2로"); assert.equal(R.to("갤럭시 S26"), "갤럭시 S26으로"); assert.equal(R.to("갤럭시 A17"), "갤럭시 A17로"); assert.equal(R.obj("아이폰 18 프로 맥스"), "아이폰 18 프로 맥스를"); assert.equal(R.topic("LG 와인폰"), "LG 와인폰은"); assert.equal(R.to("갤럭시 S25 FE"), "갤럭시 S25 FE로"); assert.equal(R.to("아이폰 SE3"), "아이폰 SE3으로"); });
test("안드로이드 6 폰에는 어느 폰에서 옮겨도 카톡과 모바일 신분증을 못 쓴다", () => { for (const f of ["galaxy", "oldgalaxy", "android", "iphone"]) { const x = s(f, P.folder2); assert.equal(x.talk, "never"); assert.equal(x.idcard, "never"); assert.equal(x.talkpics, "gone"); assert.equal(n(f, P.folder2), 5); } });
test("안드로이드 12 이상인 갤럭시끼리, 아이폰끼리만 카톡이 함께 옮겨진다", () => { assert.equal(s("oldgalaxy", P.a17).talk, "gone"); assert.equal(s("oldgalaxy", P.a17).talkpics, "gone"); assert.equal(n("oldgalaxy", P.a17), 5); assert.equal(s("galaxy", P.a17).talk, "stay"); assert.equal(s("iphone", P.i17).talk, "stay"); for (const [f, p] of [["android", P.a17], ["iphone", P.a17], ["galaxy", P.i17], ["galaxy", P.style], ["android", P.style]]) assert.equal(s(f, p).talk, "gone"); assert.equal(n("galaxy", P.a17), 3); assert.equal(n("galaxy", P.i17), 5); });
test("카톡이 옮겨질 때도 조건을 알리고 임시 백업을 함께 권한다", () => { for (const [f, p] of [["galaxy", P.a17], ["iphone", P.i17]]) { const i = R.follow(f, p).find((x) => x.id === "talk"); assert.match(i.spare, /임시 백업.*비밀번호.*14일.*사진과 파일, 오픈채팅, 비밀채팅.*빠집니다/); assert.ok(i.doc.includes("talk")); } assert.match(R.follow("galaxy", P.a17).find((i) => i.id === "talk").mind, /먼저 깔면 옮겨지지 않습니다/); assert.match(R.lead(P.a17, R.follow("galaxy", P.a17), { weeks: 4 }).join(" "), /안드로이드 12 이상일 때만/); });
test("카톡을 못 쓰는 폰으로 바꿀 때도 대화를 남기는 방법이 있다", () => { const i = R.follow("galaxy", P.folder2).find((x) => x.id === "talk"); assert.match(i.save, /내보내기/); assert.ok(R.todo(R.follow("galaxy", P.folder2)).some((x) => x.id === "talk")); });
test("떨어지는 것에는 까닭이, 챙길 수 있는 것에는 방법이, 모두에 공식 안내가 있다", () => { for (const f of R.FROMS) for (const p of Object.values(P)) for (const i of R.follow(f.id, p)) { assert.ok([i.doc].flat().every((d) => guide.docs[d]) && (i.why || i.s === "stay"), `${f.id} ${p.id} ${i.id}`); assert.ok([R.how(f.id, p).doc].flat().every((d) => guide.docs[d])); if (i.s === "gone") assert.ok(i.save); } });
test("제목과 설명은 고른 폰에 따라 달라진다", () => { const dead = R.follow("galaxy", P.folder2), live = R.follow("galaxy", P.a17), g = R.FROMS[0]; assert.equal(R.sentence(g, P.folder2, dead), "갤럭시에서 갤럭시 폴더2로 바꾸면 카톡이 안 깔립니다"); assert.equal(R.sentence(g, P.a17, live), "갤럭시에서 갤럭시 A17로 바꾸면 3가지가 안 따라옵니다"); const l = R.lead(P.folder2, dead, { weeks: 4 }).join(" "); assert.match(l, /24편 중 7편이 이 폰을 권했습니다/); assert.match(l, /그중 6편은 카톡도 된다고/); assert.match(R.lead(P.a17, live, { weeks: 4 })[0], /꼽았습니다/); });
test("새 주의 답을 아직 읽지 않았으면 읽은 것만으로 센다", () => { const say = (best) => { const p = { ...P.folder2, best: { ...P.folder2.best, ...best } }; return R.lead(p, R.follow("galaxy", p), { weeks: 4 }).join(" "); }; assert.match(say({ read: 6, can: 5 }), /원문을 읽은 6편 가운데 5편은 카톡도 된다고/); assert.match(say({ read: 7, can: 7 }), /모두 카톡도 된다고/); assert.doesNotMatch(say({ read: 0, can: 0 }), /된다고/); });
test("백업이 새 폰을 받기 전에 지워지면 챙긴 것으로 치지 않고 전날 밤에 다시 하라고 알린다", () => {
  const items = R.follow("galaxy", P.i17), late = { day: "2027-01-20", backed: "2026-12-29" }, now = new Date("2026-12-29T00:00:00Z");
  assert.ok(R.early(items, "2027-01-20", "2026-12-29") && R.early(items, "2027-01-12", "2026-12-29") && !R.early(items, "2027-01-11", "2026-12-29") && !R.early(items, "", "2026-12-29"));
  assert.deepEqual(R.settledDone(items, ["talk", "bank"], late.day, late.backed), ["bank"]);
  const m = R.memo(R.FROMS[0], P.i17, items, { ...late, done: ["talk", "bank"], link: "https://x.test/" }); assert.match(m, /챙긴 것: 은행 인증서/); assert.match(m, /- 카톡 대화: .*임시 백업/); assert.match(m, /2월 2일\(화\)까지만/);
  const c = R.calendar(R.FROMS[0], P.i17, items, { ...late, link: "https://x.test/" }, now).replace(/\r\n /g, ""); assert.match(c, /DTSTART;TZID=Asia\/Seoul:20270201T200000/); assert.doesNotMatch(c, /12월 29일/);
});
test("카톡을 못 쓰는 폰은 챙길 것이 네 가지고, 글에 깔 수 없는 이유와 남기는 방법이 따로 나온다", () => {
  const items = R.follow("iphone", P.folder2); assert.deepEqual(R.todo(items).map((i) => i.id), ["talk", "talkpics", "transit", "bank"]); assert.match(items.find((i) => i.id === "talk").save, /텍스트 메시지만 보내기/); assert.match(R.follow("galaxy", P.folder2).find((i) => i.id === "talk").save, /‘텍스트만 보내기’/);
  const m = R.memo(R.FROMS[3], P.folder2, items, { day: "", done: [], link: "" }); assert.match(m, /- 카카오톡: .*안드로이드 9 이상에서만/); assert.match(m, /- 카톡 대화: 남길 대화는/);
});
test("답에서 빠진 폰도 문장이 만들어진다", () => assert.match(R.lead({ ...P.folder2, best: null }, R.follow("galaxy", P.folder2), { weeks: 4 }).join(" "), /안드로이드 9부터 됩니다.*권하지 않은 폰입니다/));
test("카톡 백업은 백업한 날부터, 모르면 전날 밤부터 14일을 센다", () => { assert.equal(R.deadline("2026-12-31"), "2027-01-13"); assert.equal(R.deadline("2027-01-02", "2026-12-29"), "2027-01-12"); assert.equal(R.deadline("2027-01-02", "엉뚱한 값"), "2027-01-15"); assert.ok(!R.isDay("2027-13-40") && !R.isDay(7) && !R.isDay(null)); assert.equal(R.kday("2027-01-13"), "1월 13일(수)"); });
test("캘린더에는 전날 밤과, 카톡을 쓸 수 있는 폰이면 백업이 지워지기 전날이 들어간다", () => {
  const now = new Date("2026-12-29T00:00:00Z"), one = R.calendar(R.FROMS[0], P.a17, R.follow("galaxy", P.a17), { day: "2027-01-02", link: "https://x.test/" }, now), two = R.calendar(R.FROMS[0], P.i17, R.follow("galaxy", P.i17), { day: "2027-01-02", link: "https://x.test/" }, now), early = R.calendar(R.FROMS[0], P.i17, R.follow("galaxy", P.i17), { day: "2027-01-02", backed: "2026-12-29", link: "https://x.test/" }, now); assert.match(early, /DTSTART;TZID=Asia\/Seoul:20270111T200000/); assert.match(one.replace(/\r\n /g, ""), /스마트 스위치 앱을 열고.*임시 백업/);
  assert.equal(one.match(/BEGIN:VEVENT/g).length, 2); assert.equal(two.match(/BEGIN:VEVENT/g).length, 2); assert.match(two, /DTSTART;TZID=Asia\/Seoul:20270101T200000/); assert.match(two, /DTSTART;TZID=Asia\/Seoul:20270114T200000/);
  for (const line of two.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, line);
});
test("가족에게 보낼 글에는 남은 것만 방법을 적는다", () => { const items = R.follow("galaxy", P.a17), t = R.memo(R.FROMS[0], P.a17, items, { day: "2027-01-02", done: ["bank"], link: "https://x.test/" }); assert.match(t, /먼저 연락처, 사진, 문자: .*스마트 스위치/); assert.match(t, /카톡 대화: .*임시 백업/); assert.match(t, /교통카드 잔액: /); assert.doesNotMatch(t, /은행 인증서: /); assert.match(t, /챙긴 것: 은행 인증서/); assert.match(t, /https:\/\/x\.test\/$/); });
test("붙여 넣은 답에서 폰 이름을 찾고, 긴 이름을 먼저 본다", () => { const L = [["a17", "갤럭시 A17"], ["a1", "갤럭시 A1"], ["i", "아이폰 18 프로"], ["im", "아이폰 18 프로 맥스"], ["galaxy-folder2", "갤럭시 폴더2"], ["z", "갤럭시 Z 폴드8"]].map(([id, ko]) => ({ id, ko })), ids = (t) => R.findPhones(t, L).map((p) => p.id); assert.deepEqual(ids("Galaxy A17이나 iPhone 18 Pro Max"), ["a17", "im"]); assert.deepEqual(ids("갤럭시 폴더 2, 그리고 A17 LTE"), ["galaxy-folder2", "a17"]); assert.deepEqual(ids("Galaxy Z Fold8 추천"), ["z"]); assert.deepEqual(ids("Galaxy A17 5G, 갤럭시 Z 폴드8 5G"), ["a17", "z"]); assert.deepEqual(ids("좋은 폰이 많습니다"), []); });
test("위험한 글자는 화면에 그대로 넣지 않는다", () => assert.equal(R.esc('<img src=x onerror="1">'), "&lt;img src=x onerror=&quot;1&quot;&gt;"));
test("카톡은 안드로이드 9부터 되고, 오래된 안드로이드에서는 백업이 막혔을 수 있다고 알린다", () => { const talk = (from, os) => R.follow(from, { ...P.folder2, os }).find((i) => i.id === "talk"); assert.equal(talk("galaxy", 8).s, "never"); assert.notEqual(talk("galaxy", 9).s, "never"); assert.match(talk("android", 14).save, /안드로이드 8 이하면/); assert.doesNotMatch(talk("iphone", 14).save, /안드로이드 8 이하면/); });
test("알림은 카톡을 못 쓰는 폰이면 전날 밤만, 지난 날은 빼고 넣는다", () => {
  const at = (d, hour) => new Date(`${d}T${String(hour).padStart(2, "0")}:00:00+09:00`), ids = (from, p, o, d, hour = 9) => R.alarms(R.follow(from, p), o, at(d, hour)).map((a) => `${a.id} ${a.start}`), day = "2027-01-02";
  assert.deepEqual(ids("galaxy", P.folder2, { day }, "2026-12-29"), ["eve 2027-01-01"]); assert.deepEqual(ids("galaxy", P.a17, { day }, "2026-12-29"), ["eve 2027-01-01", "talk 2027-01-14"]);
  assert.deepEqual(ids("galaxy", P.a17, { day }, "2027-01-02"), ["talk 2027-01-14"]); assert.deepEqual(ids("galaxy", P.a17, { day }, "2027-01-15"), ["talk 2027-01-15"]); assert.deepEqual(ids("galaxy", P.a17, { day }, "2027-01-16"), []);
  assert.deepEqual(ids("galaxy", P.folder2, { day }, "2027-01-01", 19), ["eve 2027-01-01"]); assert.deepEqual(ids("galaxy", P.folder2, { day }, "2027-01-01", 22), []); assert.deepEqual(ids("galaxy", P.a17, { day }, "2027-01-01", 22), ["talk 2027-01-14"]);
  assert.deepEqual(ids("galaxy", P.a17, { day }, "2027-01-14", 21), ["talk 2027-01-15"]); assert.deepEqual(ids("galaxy", P.a17, { day }, "2027-01-15", 21), []);
  assert.deepEqual(ids("iphone", P.a17, { day, backed: "2026-12-25" }, "2026-12-29"), ["eve 2027-01-01", "talk 2027-01-07"]);
});
test("백업은 새 폰에서 로그인하기 전에 하라고 하고, 옛 폰 카톡이 막혔을 때의 길도 알린다", () => {
  const talk = (from, p) => R.follow(from, p).find((i) => i.id === "talk").save; assert.match(talk("iphone", P.a17), /^새 폰에서 카톡에 로그인하기 전에/); for (const t of [talk("iphone", P.a17), R.follow("galaxy", P.a17).find((i) => i.id === "talk").spare]) assert.match(t, /오픈채팅, 비밀채팅, 4,000자 이상인 긴 글은 빠집니다/);
  for (const f of ["oldgalaxy", "android"]) for (const p of [P.a17, P.folder2]) assert.match(talk(f, p), /안드로이드 8 이하면 카톡이 이미 막혔을 수 있습니다.*PC 카톡/); for (const p of [P.a17, P.folder2]) assert.doesNotMatch(talk("iphone", p), /PC 카톡/);
});
test("확인하지 못한 것은 된다고 하지 않는다", () => {
  const save = (p, id) => R.follow("galaxy", p).find((i) => i.id === id).save; assert.match(save(P.folder2, "bank"), /은행 앱이 되는지 확인하지 못했습니다/); assert.doesNotMatch(save(P.a17, "bank"), /확인하지 못/);
  assert.match(save({ ...P.a17, ko: "스타일폴더2", nfc: "unknown" }, "idcard"), /^스타일폴더2는 발급에 쓰는 NFC가 있는지 확인하지 못했습니다/); assert.doesNotMatch(save(P.a17, "idcard"), /확인하지 못/);
});
test("한 번도 말하지 않은 것만 말하지 않았다고 한다", () => {
  const say = (care) => R.lead({ ...P.a17, best: { text: "효도폰 추천해 줘", answers: 24, n: 14, care: { of: 14, ...care } } }, R.follow("galaxy", P.a17), { weeks: 4 }).join(" ");
  assert.match(say({ talk: 1, transit: 0, idcard: 0, bank: 0 }), /AI 답 14편 가운데 이 3가지를 챙기라고 한 답은 없었습니다/); assert.match(say({ talk: 1, transit: 2, idcard: 0, bank: 1 }), / 신분증을 챙기라고 한 답은 없었습니다/); assert.doesNotMatch(say({ talk: 0, transit: 1, idcard: 1, bank: 1 }), /없었습니다/);
  assert.match(say({ of: 9, transit: 0, idcard: 0, bank: 0 }), /24편 중 14편이 이 폰을 권했습니다\. 원문을 읽은 9편 가운데 이 3가지를/);
});
test("카톡 된다는 답이 이어지면 몇 주째인지 말하고, 새 주를 아직 안 읽었으면 읽은 주까지만 말한다", () => {
  const say = (best) => R.lead({ ...P.folder2, os: 6, best: { text: "효도폰 추천해 줘", answers: 71, n: 11, ...best } }, R.follow("galaxy", P.folder2), { weeks: 10 }).join(" "), run = { n: 5, till: "2026-12-27", from: "2026-11-29" };
  assert.match(say({ read: 11, can: 8, run }), /5주째 나오고 있습니다/); assert.match(say({ read: 10, can: 8, run }), /12월 27일 주까지 5주 내리/); assert.match(say({ read: 11, can: 8, run: { ...run, n: 1 } }), /그중 8편은 카톡도 된다고/); assert.doesNotMatch(say({ read: 11, can: 0, run: { ...run, n: 0 } }), /된다고/);
});
test("두 화면 맞대기의 결과는 아예 못 쓰는 것과 챙길 것을 가른다", () => {
  const [dead, body] = R.landed(R.FROMS[0], P.folder2, R.follow("galaxy", P.folder2)); assert.match(dead, /^카톡이 안\s깔립니다$/); assert.match(body, /바꿀 때 카톡, 신분증은 새 폰에서 아예 못 씁니다\. 옛 폰에서 챙길 것은 4가지입니다/); assert.equal(R.todo(R.follow("galaxy", P.folder2)).length, 4);
  const [some, care] = R.landed(R.FROMS[0], P.a17, R.follow("galaxy", P.a17)); assert.match(some, /^3가지가 안\s들어왔습니다$/); assert.match(care, /교통카드, 신분증, 인증서는 옛 폰에서 따로 챙겨야 합니다/); assert.doesNotMatch(care, /못 씁니다/);
});
test("AI에게 물을 말에는 지금 쓰는 폰과 옮길 것이 든다", () => { for (const f of R.FROMS) assert.match(R.question(f), /카톡 대화와 사진, 교통카드 잔액, 모바일 신분증, 은행 인증서/); assert.match(R.question(R.FROMS[0]), /이상\)를 쓰십니다/); assert.match(R.question(R.FROMS[2]), /안드로이드 폰을 쓰십니다/); assert.match(R.question(R.FROMS[3]), /아이폰을 쓰십니다/); });
test("새 주를 이틀 넘게 못 받으면 묵은 숫자라고 알린다", () => { assert.equal(R.stale(["2026-12-27"], "2027-01-05"), false); assert.equal(R.stale(["2026-12-27"], "2027-01-06"), true); });
