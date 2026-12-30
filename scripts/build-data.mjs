// data/raw 의 GenRank 답변에서 폰마다 몇 편이 권했는지 세어 data/genrank.json 을 만든다. 답변 원문은 저장하지 않는다.
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BRANDS } from "../src/brands.js";
import { aiOf } from "../src/ais.js";
const ROOT = fileURLToPath(new URL("..", import.meta.url)), RAW = join(ROOT, "data/raw"), json = async (p) => JSON.parse(await readFile(p, "utf8"));
export const SLUGS = ["electronics-phones-best-general-4", "electronics-phones-best-general-2", "electronics-phones-best-general-3", "electronics-phones-best-general-5", "smartphones-available-today-ko"], WEEKS = 10, MIN = 3;
const { special } = await json(join(ROOT, "data/phones.json")), reviewed = await json(join(ROOT, "data/reviewed.json"));
export const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);

// 같은 폰을 “삼성 갤럭시 A17 LTE”, “Samsung Galaxy A17”처럼 다르게 적은 것을 한 이름으로 모은다. 시리즈 이름과 가게 이름은 세지 않는다.
const BRAND = [[/xiaomi|샤오미/gi, ""], [/\bpoco\b|포코/gi, "포코"], [/redmi|레드미/gi, "레드미"], [/oppo|오포/gi, "오포"], [/vivo|비보/gi, "비보"], [/oneplus|원플러스/gi, "원플러스"], [/honor|아너/gi, "아너"], [/huawei|화웨이/gi, "화웨이"], [/motorola|모토로라/gi, "모토로라"], [/nothing|낫싱/gi, "낫싱"], [/pixel|픽셀/gi, "픽셀"], [/galaxy|갤럭시/gi, "갤럭시"], [/iphone|아이폰/gi, "아이폰"]];
const WORD = [[/\bpro\b/gi, "프로"], [/\bmax\b/gi, "맥스"], [/\bultra\b/gi, "울트라"], [/\bplus\b|\+/gi, " 플러스"], [/fold(?=\s*\d|\b)/gi, "폴드"], [/flip/gi, "플립"], [/\bair\b/gi, "에어"], [/\bnote\b/gi, "노트"], [/leica/gi, "라이카"], [/\brazr\b/gi, "레이저"], [/\bduo\b/gi, "듀오"], [/quantum/gi, "퀀텀"]];
const LATIN = { 갤럭시: "galaxy", 아이폰: "iphone", 픽셀: "pixel", 샤오미: "xiaomi", 포코: "poco", 레드미: "redmi", 오포: "oppo", 비보: "vivo", 원플러스: "oneplus", 아너: "honor", 화웨이: "huawei", 모토로라: "motorola", 낫싱: "nothing", 폴드: "fold", 플립: "flip", 울트라: "ultra", 프로: "pro", 맥스: "max", 플러스: "plus", 에어: "air", 듀오: "duo", 점프: "jump", 버디: "buddy", 와이드: "wide", 퀀텀: "quantum", 노트: "note", 레이저: "razr", 라이카: "leica" };
export function phoneOf({ slug, name }) {
  if (special[slug]) return special[slug];
  if (/[\/,&]| and /i.test(name)) return null;
  let s = ` ${name} `.replace(/\([^)]*\)/g, " ").replace(/samsung|삼성전자|삼성|apple|애플|google|구글/gi, " ").replace(/\bSM-[A-Z]\d+\w*/gi, " ").replace(/\d+ ?(gb|tb)|공기계|자급제|효도폰|안심실버폰|스마트폰|휴대폰|\b(5g|lte|4g)\b/gi, " ");
  if (/시리즈|series|폴더|와인/i.test(s)) return null;
  const mi = /xiaomi|샤오미/i.test(s);
  for (const [re, to] of [...BRAND, ...WORD]) s = s.replace(re, to);
  s = s.replace(/\s+/g, " ").trim();
  if (mi && !/^(포코|레드미)/.test(s)) s = `샤오미 ${s}`;
  if (!/\d|에어|듀오/.test(s)) return null;
  if (/^(z ?(폴드|플립)|a\d|s\d|점프|버디|와이드|퀀텀)/i.test(s)) s = `갤럭시 ${s}`;
  s = s.replace(/(\d)(플러스|울트라)/g, "$1 $2").replace(/z ?(폴드|플립) ?(\d)/gi, "Z $1$2").replace(/(폴드|플립)(\d) ?울트라/, "$1$2 울트라").replace(/(점프|버디|와이드|퀀텀) (\d)/, "$1$2").replace(/갤럭시 ([asz])(?=\d)/i, (m) => m.toUpperCase()).replace(/아이폰 se ?(\d?).*/i, "아이폰 SE$1").replace(/(\d)E\b/, "$1e").trim();
  const kind = /^갤럭시/.test(s) ? "galaxy" : /^아이폰/.test(s) ? "iphone" : /^(픽셀|샤오미|포코|레드미|모토로라|오포|비보|낫싱|원플러스|아너)/.test(s) ? "android" : null;
  const id = Object.entries(LATIN).reduce((t, [k, v]) => t.replaceAll(k, v), s.toLowerCase()).replace(/[^a-z0-9가-힣]+/g, "-").replace(/^-|-$/g, "");
  return kind && /^[a-z0-9-]+$/.test(id) ? { id, ko: s, kind } : null;
}

async function load() {
  const dirs = (await readdir(RAW)).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort().reverse(), rows = [], asked = {};
  for (const week of dirs) {
    if (Object.keys(asked).length === WEEKS) break;
    const got = [];
    for (const slug of SLUGS) {
      const d = await json(join(RAW, week, "q", `${slug}.json`)).catch(() => null);
      if (!d) continue;
      for (const r of d.responses) if (r.status === "ok" && r.response_text?.trim()) got.push({ week, slug, text: d.question.text, ai: d.models.find((m) => m.model_id === r.model_id)?.name ?? "이름 없음", weight: d.models.find((m) => m.model_id === r.model_id)?.weight ?? 0, body: r.response_text, entities: r.entities ?? [], citations: r.citations ?? [] });
    }
    if (got.length) { asked[week] = { questions: new Set(got.map((g) => g.slug)).size, answers: got.length }; rows.push(...got); }
  }
  return { rows, weeks: Object.keys(asked), asked };
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const { rows, weeks, asked } = await load(), phones = new Map(), unread = [], other = new Map();
  for (const r of rows) {
    const seen = new Map();
    for (const e of r.entities) { const p = phoneOf(e); if (p && !seen.has(p.id)) seen.set(p.id, { p, e }); if (!p) other.set(e.name, (other.get(e.name) ?? 0) + 1); }
    r.phones = [...seen.keys()];
    // 답에서 이름이 나온 차례(rank)대로 늘어놓은 폰. 어느 폰인지 알 수 없는 폴더폰을 먼저 말했으면 맨 먼저 권한 폰을 모르는 것으로 둔다.
    const line = [...r.entities].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99)), top = line.findIndex((e) => phoneOf(e));
    r.order = [...new Set(line.map((e) => phoneOf(e)?.id).filter(Boolean))]; r.vague = line.slice(0, top < 0 ? line.length : top).some((e) => /폴더|버튼폰|피처폰/.test(e.name));
    for (const { p, e } of seen.values()) {
      const x = phones.get(p.id) ?? phones.set(p.id, { ...p, answers: 0, q: {}, week: Object.fromEntries(weeks.map((w) => [w, 0])), by: {}, slugs: {} }).get(p.id);
      x.answers++; x.q[r.slug] = (x.q[r.slug] ?? 0) + 1; x.week[r.week]++; x.by[r.ai] = (x.by[r.ai] ?? 0) + 1; x.slugs[e.slug] = (x.slugs[e.slug] ?? 0) + 1;
    }
    // 카톡을 깔 수 없는 폰을 권한 답은 카톡에 대해 뭐라고 했는지 원문을 읽고 판정한 것만 센다.
    r.key = hash(`${r.week}|${r.ai}|${r.slug}|${r.body}`);
    for (const id of r.phones) if (phones.get(id).talk === "no" && !reviewed.talk[r.key]) unread.push(`${r.key} ${r.week} ${r.ai}`);
  }
  // 옛 폰에서 챙기라고 말한 답을 찾는다. 챙기는 이야기가 들었을 낱말을 넓게 잡아 걸린 답만 원문을 읽고, 무엇을 챙기라고 했는지(keeps) 적어 둔 것을 센다.
  // 걸리지 않은 답은 말하지 않은 것으로 센다. 걸렸는데 아직 읽지 않은 답은 전체 편수(of)에서도 뺀다.
  const HINT = /옮기|옮길|옮겨|(이전|기존|쓰던) ?(폰|기기|휴대폰|스마트폰)에서|데이터 ?이전|자료 ?(이전|이동)|스마트 ?스위치|smart ?switch|백업|복원|마이그레이션|인증서|재발급|교통 ?카드|티머니|캐시비|t-?money|신분증|면허증/i;
  for (const r of rows) { const v = reviewed.care[r.key]; r.read = !HINT.test(r.body) || !!v; r.keeps = v?.keeps ?? []; if (!r.read) unread.push(`${r.key} ${r.week} ${r.ai} 챙기기 ${r.slug}`); }
  const CARE = ["talk", "talkpics", "transit", "idcard", "bank"], careIn = (own) => { const ok = own.filter((r) => r.read); return { of: ok.length, n: ok.filter((r) => r.keeps.length).length, ...Object.fromEntries(CARE.map((k) => [k, ok.filter((r) => r.keeps.includes(k)).length])) }; };
  const care = { ...careIn(rows), at: rows.map((r, i) => (r.keeps.length ? i : -1)).filter((i) => i >= 0) }, told = rows.filter((r) => r.keeps.length); if (told.length === 1) { const { week, ai, quote, gap } = reviewed.care[told[0].key]; care.one = { week, ai, slug: told[0].slug, quote, gap }; }
  // 화면에 따옴표로 옮긴 말이 그 답의 원문에 글자 그대로 있는지 대조한다. 다르면 숫자를 만들지 않고 멈춘다.
  for (const r of rows) for (const v of [reviewed.talk[r.key], reviewed.care[r.key]]) if (v?.quote && !r.body.includes(v.quote)) { console.error(`${r.week} ${r.ai} 답에 “${v.quote}”라는 말이 없습니다. data/reviewed.json 을 고쳐 주세요.`); process.exit(1); }
  // 새 폰으로 안 따라오는 것을 AI가 말하기는 했는지 질문마다 센다. 낱말이 있는지만 본다. pay와 bankapp은 헷갈릴 만한 이웃 낱말이다.
  const SAID = { talk: /카카오 ?톡|카톡|kakao ?talk/i, transit: /교통 ?카드|티머니|캐시비|t-?money/i, idcard: /신분증|면허증/, bank: /인증서/, pay: /삼성 ?페이|삼성 ?월렛|samsung ?(?:pay|wallet)/i, bankapp: /은행|뱅킹|금융 ?앱/ };
  const saidIn = (own) => Object.fromEntries(Object.entries(SAID).map(([k, re]) => [k, own.filter((r) => re.test(r.body)).length]));
  // 답이 든 출처 가운데 옮기는 법을 안내하는 기관의 쪽이 몇 건인지
  const GUIDES = /^https?:\/\/([\w-]+\.)*(cs\.kakao\.com|tmoney\.co\.kr|mobileid\.go\.kr|support\.apple\.com|support\.google\.com)(\/|$)/i, links = rows.flatMap((r) => r.citations.map((c) => c.url ?? ""));
  const cited = { n: links.length, guides: links.filter((u) => GUIDES.test(u)).length };
  // 이번 주에도 잰 AI가 앞, 지금은 재지 않는 AI가 뒤다.
  const last = new Set(rows.filter((r) => r.week === weeks[0]).map((r) => r.ai)), ais = [...new Set(rows.map((r) => r.ai))].sort((a, b) => last.has(b) - last.has(a) || a.localeCompare(b)), says = (r) => reviewed.talk[r.key]?.says ?? "";
  // 질문마다 어느 주에 어느 AI가 답했는지, 폰마다 그중 어느 답에 나왔는지를 칸 번호(주 × AI)로 적는다.
  const cell = (r) => weeks.indexOf(r.week) * ais.length + ais.indexOf(r.ai);
  const weekIn = (own, i) => { const n = {}; for (const r of own) if (r.week === weeks[i]) for (const id of r.phones) n[id] = (n[id] ?? 0) + 1; return Object.fromEntries(Object.entries(n).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))); };
  const questions = SLUGS.map((slug) => { const own = rows.filter((r) => r.slug === slug); return { slug, text: own[0]?.text, answers: own.length, said: saidIn(own), care: careIn(own), now: weekIn(own, 0), prev: weekIn(own, 1), cells: own.map(cell).sort((x, y) => x - y), phones: Object.fromEntries([...phones.values()].filter((p) => p.q[slug]).map((p) => [p.id, p.q[slug]]).sort((x, y) => y[1] - x[1])) }; }).filter((q) => q.answers);
  // “카톡 된다”는 답이 가장 새 주부터 몇 주째 이어지는지. 새 주의 답을 아직 읽지 않았으면 읽은 주까지만 센다.
  const runOf = (own) => { let i = 0; while (i < weeks.length && own.some((r) => r.week === weeks[i] && !says(r))) i++; const till = weeks[i]; let n = 0; while (weeks[i + n] && (!n || Date.parse(weeks[i + n - 1]) - Date.parse(weeks[i + n]) === 7 * 864e5) && own.some((r) => r.week === weeks[i + n] && says(r) === "can")) n++; return n ? { n, till, from: weeks[i + n - 1] } : { n }; };
  // 카톡이 된다고 한 답이 원문에 적은 말. 새 주부터 늘어놓는다. 화면에서 한 줄씩 보여 주고, 독자가 GenRank.com에서 대조하게 한다.
  const linesOf = (own) => own.filter((r) => says(r) === "can" && reviewed.talk[r.key].quote).map((r) => ({ week: r.week, ai: r.ai, quote: reviewed.talk[r.key].quote })).sort((x, y) => y.week.localeCompare(x.week) || x.ai.localeCompare(y.ai));
  // 효도폰 질문의 답을 AI마다 따로 본다. 주마다 어떤 폰을 어떤 차례로 말했는지, 그 답이 옛 폰에서 무엇을 챙기라고 했는지. 차례는 GenRank가 매긴 비중(weight)을 따른다.
  const lead = rows.filter((r) => r.slug === SLUGS[0]), picks = { slug: SLUGS[0], ais: [...new Set(lead.map((r) => aiOf(r.ai).id))].map((id) => {
    const own = lead.filter((r) => aiOf(r.ai).id === id), last = own[0], { ko } = aiOf(last.ai), now = last.week === lead[0].week ? last : null, talk = now && reviewed.talk[now.key];
    return { id, ko, at: last.weight, name: last.ai, care: careIn(own), weeks: weeks.map((w) => { const r = own.find((x) => x.week === w); return r ? r.order : null; }), vague: weeks.flatMap((w, i) => (own.find((x) => x.week === w)?.vague ? [i] : [])), ...(now ? { now: { read: now.read, keeps: now.keeps, ...(talk ? { says: talk.says, quote: talk.quote } : {}) } } : {}) };
  }).sort((a, b) => !!b.now - !!a.now || b.at - a.at || a.id.localeCompare(b.id)).map(({ at, ...a }) => a) };
  // 한 주 뒤에 같은 AI에게 다시 물었을 때 맨 먼저 말한 폰이 그대로인 적(same)과, 지난주에 말한 폰이 또 나온 수(kept)
  Object.assign(picks, { same: 0, pairs: 0, kept: 0, named: 0 });
  for (const a of picks.ais) for (let i = 0; i + 1 < weeks.length; i++) { const now = a.weeks[i], was = a.weeks[i + 1]; if (!now?.length || !was?.length || Date.parse(weeks[i]) - Date.parse(weeks[i + 1]) !== 7 * 864e5) continue; picks.named += was.length; picks.kept += was.filter((id) => now.includes(id)).length; if (a.vague.includes(i) || a.vague.includes(i + 1)) continue; picks.pairs++; picks.same += now[0] === was[0]; }
  const list = [...phones.values()].sort((x, y) => y.answers - x.answers || x.id.localeCompare(y.id)).map(({ slugs, week, by, q, ...p }) => {
    // 부모님 폰을 바꾸는 사람이 쓰므로 효도폰 질문에 나온 폰이면 그 편수를 먼저 보여 준다.
    const asks = questions.filter((x) => q[x.slug]), best = asks.find((x) => x.slug === SLUGS[0] && q[x.slug] >= MIN) ?? asks.sort((x, y) => q[y.slug] - q[x.slug])[0], own = rows.filter((r) => r.slug === best.slug && r.phones.includes(p.id));
    const read = own.filter(says), said = own.filter((r) => says(r) === "can").map(cell);
    return { ...p, q, best: { slug: best.slug, n: own.length, hits: own.map(cell).sort((x, y) => x - y), care: careIn(own), ...(p.talk === "no" ? { read: read.length, can: said.length, said, run: runOf(own), lines: linesOf(own) } : {}) }, entity: Object.entries(slugs).sort((x, y) => y[1] - x[1])[0][0] };
  });
  // 옛 원본으로 새 숫자를 덮어쓰지 않는다. 저장소에는 새 주가 있는데 이 컴퓨터의 data/raw 가 옛날 것일 때 생긴다.
  const before = await json(join(ROOT, "data/genrank.json")).catch(() => null);
  if (!rows.length || (before && before.weeks[0] > weeks[0])) { console.error(`받아 둔 답변(${weeks[0] ?? "없음"})이 지금 숫자(${before?.weeks[0]})보다 오래돼 그대로 둡니다.`); process.exit(before ? 0 : 1); }
  // 한 번 쪽을 만든 폰은 답에서 빠져도 남긴다(keep). 가족에게 보낸 주소와 캘린더의 주소가 끊기지 않게 한다.
  // 쪽이 없던 폰도 지난 주의 쪽에 이름이 나오면 남긴다. 지우면 이미 나간 “빠진 폰 16종” 같은 수가 나중에 줄어든다.
  const now = new Set(list.map((p) => p.id)), shown = new Set((before?.weekly ?? []).flatMap((w) => Object.keys(w.phones))), kept = [...Object.entries(special).map(([entity, p]) => ({ ...p, entity, keep: true })), ...(before?.phones ?? []).map((p) => ({ ...p, keep: p.keep || p.answers >= MIN }))];
  for (const p of list) if (before?.phones.some((x) => x.id === p.id && (x.answers >= MIN || x.keep))) p.keep = true;
  for (const { id, ko, kind, flip, os, since, nfc, doc, talk, entity, keep } of kept) if (!now.has(id) && (shown.has(id) || (keep && kind !== "button"))) { now.add(id); list.push({ id, ko, kind, flip, os, since, nfc, doc, talk, ...(keep && kind !== "button" ? { keep } : {}), answers: 0, q: {}, best: null, entity }); }
  // 주마다 폰이 몇 편에 나왔는지. “이번 주” 쪽이 지난주와 견준다. 10주를 벗어난 주도 지우지 않고 남겨, 그 주의 주소가 끊기지 않게 한다.
  const weekly = weeks.map((week) => { const own = rows.filter((r) => r.week === week), n = {}, can = {}; for (const r of own) for (const id of r.phones) { n[id] = (n[id] ?? 0) + 1; if (says(r) === "can" && phones.get(id).talk === "no") can[id] = [...(can[id] ?? []), r.ai]; } return { week, answers: own.length, ais: new Set(own.map((r) => r.ai)).size, care: careIn(own).n, unread: own.filter((r) => !r.read || r.phones.some((id) => phones.get(id).talk === "no" && !says(r))).length, can, phones: Object.fromEntries(Object.entries(n).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))) }; });
  for (const w of before?.weekly ?? []) if (!weekly.some((x) => x.week === w.week)) weekly.push(w); weekly.sort((x, y) => y.week.localeCompare(x.week));
  // 브랜드마다 그 브랜드의 폰을 하나라도 권한 답의 수. 주마다 센 것은 새 주가 앞이다. 한 번 나온 브랜드는 0편이 되어도 남긴다. 남아 있는 폰의 쪽이 그 브랜드 쪽으로 이어지기 때문이다.
  const brands = BRANDS.map((b) => { const ids = new Set(list.filter(b.test).map((p) => p.id)), own = rows.filter((r) => r.phones.some((id) => ids.has(id))); return { id: b.id, answers: own.length, week: weeks.map((w) => own.filter((r) => r.week === w).length) }; }).filter((b) => b.answers || before?.brands?.some((x) => x.id === b.id));
  const out = { weeks, asked, answers: rows.length, ais, care, cited, picks, questions, brands, weekly, phones: list };
  await writeFile(join(ROOT, "data/genrank.json"), `${JSON.stringify(out, null, 1)}\n`);
  console.log(`${weeks.join(", ")} 답변 ${rows.length}편, 폰 ${list.length}종, 효도폰 답에서 말한 편수 ${JSON.stringify(questions[0].said)}, 챙기라고 한 답 ${care.of}편 중 ${care.n}편, 출처 ${cited.n}건 중 안내 기관 ${cited.guides}건`);
  if (unread.length) console.log(`원문을 읽고 판정해야 할 답 ${unread.length}편\n${unread.join("\n")}`);
  if (process.argv.includes("--names")) { console.log(list.map((p) => `${p.answers} ${p.id} | ${p.ko} | ${p.kind}`).join("\n")); console.log([...other].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([n, c]) => `${c} ${n}`).join(" / ")); }
}
