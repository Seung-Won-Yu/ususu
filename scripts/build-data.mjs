// data/raw 의 GenRank 답변에서 폰마다 몇 편이 권했는지 세어 data/genrank.json 을 만든다. 답변 원문은 저장하지 않는다.
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("..", import.meta.url)), RAW = join(ROOT, "data/raw"), json = async (p) => JSON.parse(await readFile(p, "utf8"));
export const SLUGS = ["electronics-phones-best-general-4", "electronics-phones-best-general-2", "electronics-phones-best-general-3", "electronics-phones-best-general-5", "smartphones-available-today-ko"], WEEKS = 4, MIN = 3;
const { special } = await json(join(ROOT, "data/phones.json")), reviewed = await json(join(ROOT, "data/reviewed.json"));
export const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);

// 같은 폰을 “삼성 갤럭시 A17 LTE”, “Samsung Galaxy A17”처럼 다르게 적은 것을 한 이름으로 모은다. 시리즈 이름과 가게 이름은 세지 않는다.
const BRAND = [[/xiaomi|샤오미/gi, ""], [/\bpoco\b|포코/gi, "포코"], [/redmi|레드미/gi, "레드미"], [/oppo|오포/gi, "오포"], [/vivo|비보/gi, "비보"], [/oneplus|원플러스/gi, "원플러스"], [/honor|아너/gi, "아너"], [/huawei|화웨이/gi, "화웨이"], [/motorola|모토로라/gi, "모토로라"], [/nothing|낫싱/gi, "낫싱"], [/pixel|픽셀/gi, "픽셀"], [/galaxy|갤럭시/gi, "갤럭시"], [/iphone|아이폰/gi, "아이폰"]];
const WORD = [[/\bpro\b/gi, "프로"], [/\bmax\b/gi, "맥스"], [/\bultra\b/gi, "울트라"], [/\bplus\b|\+/gi, " 플러스"], [/fold(?=\s*\d|\b)/gi, "폴드"], [/flip/gi, "플립"], [/\bair\b/gi, "에어"], [/\bnote\b/gi, "노트"], [/leica/gi, "라이카"], [/\brazr\b/gi, "레이저"], [/\bduo\b/gi, "듀오"], [/quantum/gi, "퀀텀"]];
const LATIN = { 갤럭시: "galaxy", 아이폰: "iphone", 픽셀: "pixel", 샤오미: "xiaomi", 포코: "poco", 레드미: "redmi", 오포: "oppo", 비보: "vivo", 원플러스: "oneplus", 아너: "honor", 화웨이: "huawei", 모토로라: "motorola", 낫싱: "nothing", 폴드: "fold", 플립: "flip", 울트라: "ultra", 프로: "pro", 맥스: "max", 플러스: "plus", 에어: "air", 듀오: "duo", 점프: "jump", 버디: "buddy", 와이드: "wide", 퀀텀: "quantum", 노트: "note", 레이저: "razr", 라이카: "leica" };
export function phoneOf({ slug, name }) {
  if (special[slug]) return special[slug];
  if (/[\/,]/.test(name)) return null;
  let s = ` ${name} `.replace(/\([^)]*\)/g, " ").replace(/samsung|삼성전자|삼성|apple|애플|google|구글/gi, " ").replace(/\d+ ?(gb|tb)|공기계|자급제|효도폰|안심실버폰|스마트폰|휴대폰|\b(5g|lte|4g)\b/gi, " ");
  if (/시리즈|series|폴더|와인/i.test(s)) return null;
  const mi = /xiaomi|샤오미/i.test(s);
  for (const [re, to] of [...BRAND, ...WORD]) s = s.replace(re, to);
  s = s.replace(/\s+/g, " ").trim();
  if (mi && !/^(포코|레드미)/.test(s)) s = `샤오미 ${s}`;
  if (!/\d|에어|듀오/.test(s)) return null;
  if (/^(z ?(폴드|플립)|a\d|s\d|점프|버디|와이드|퀀텀)/i.test(s)) s = `갤럭시 ${s}`;
  s = s.replace(/z ?(폴드|플립) ?(\d)/gi, "Z $1$2").replace(/(폴드|플립)(\d) ?울트라/, "$1$2 울트라").replace(/(점프|버디|와이드|퀀텀) (\d)/, "$1$2").replace(/갤럭시 ([asz])(?=\d)/i, (m) => m.toUpperCase()).replace(/아이폰 se ?(\d?).*/i, "아이폰 SE$1").replace(/(\d)E\b/, "$1e").trim();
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
      for (const r of d.responses) if (r.status === "ok" && r.response_text?.trim()) got.push({ week, slug, text: d.question.text, ai: d.models.find((m) => m.model_id === r.model_id)?.name ?? "이름 없음", body: r.response_text, entities: r.entities ?? [], citations: r.citations ?? [] });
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
    for (const { p, e } of seen.values()) {
      const x = phones.get(p.id) ?? phones.set(p.id, { ...p, answers: 0, q: {}, week: Object.fromEntries(weeks.map((w) => [w, 0])), by: {}, slugs: {} }).get(p.id);
      x.answers++; x.q[r.slug] = (x.q[r.slug] ?? 0) + 1; x.week[r.week]++; x.by[r.ai] = (x.by[r.ai] ?? 0) + 1; x.slugs[e.slug] = (x.slugs[e.slug] ?? 0) + 1;
    }
    // 카톡을 깔 수 없는 폰을 권한 답은 카톡에 대해 뭐라고 했는지 원문을 읽고 판정한 것만 센다.
    r.key = hash(`${r.week}|${r.ai}|${r.slug}|${r.body}`);
    for (const id of r.phones) if (phones.get(id).talk === "no" && !reviewed.talk[r.key]) unread.push(`${r.key} ${r.week} ${r.ai}`);
  }
  // 옮기는 이야기가 들었을 낱말을 넓게 잡아 걸린 답의 원문을 읽는다. 걸리지 않은 답은 말하지 않은 것으로 센다.
  const MOVE = /옮기|옮길|옮겨|(이전|기존|쓰던) ?(폰|기기|휴대폰|스마트폰)에서|데이터 ?이전|자료 ?(이전|이동)|스마트 ?스위치|smart ?switch|백업|복원|마이그레이션|인증서|재발급/i;
  const moved = { n: 0, of: rows.length }; for (const r of rows) if (MOVE.test(r.body)) { const v = reviewed.move[r.key]; if (!v) { unread.push(`${r.key} ${r.week} ${r.ai} 옮기기 ${r.slug}`); moved.of--; } else if (v.says === "move") moved.n++; }
  // 새 폰으로 안 따라오는 것을 AI가 말하기는 했는지 질문마다 센다. 낱말이 있는지만 본다. pay와 bankapp은 헷갈릴 만한 이웃 낱말이다.
  const SAID = { talk: /카카오 ?톡|카톡|kakao ?talk/i, transit: /교통 ?카드|티머니|캐시비|t-?money/i, idcard: /신분증|면허증/, bank: /인증서/, pay: /삼성 ?페이|삼성 ?월렛|애플 ?페이/i, bankapp: /은행|뱅킹|금융 ?앱/ };
  const saidIn = (own) => Object.fromEntries(Object.entries(SAID).map(([k, re]) => [k, own.filter((r) => re.test(r.body)).length]));
  // 답이 든 출처 가운데 옮기는 법을 안내하는 기관의 쪽이 몇 건인지
  const GUIDES = /^https?:\/\/([\w-]+\.)*(cs\.kakao\.com|tmoney\.co\.kr|mobileid\.go\.kr|support\.apple\.com|support\.google\.com)(\/|$)/i, links = rows.flatMap((r) => r.citations.map((c) => c.url ?? ""));
  const cited = { n: links.length, guides: links.filter((u) => GUIDES.test(u)).length };
  const ais = [...new Set(rows.map((r) => r.ai))].sort(), says = (r) => reviewed.talk[r.key]?.says ?? "";
  // 질문마다 어느 주에 어느 AI가 답했는지, 폰마다 그중 어느 답에 나왔는지를 칸 번호(주 × AI)로 적는다.
  const cell = (r) => weeks.indexOf(r.week) * ais.length + ais.indexOf(r.ai);
  const questions = SLUGS.map((slug) => { const own = rows.filter((r) => r.slug === slug); return { slug, text: own[0]?.text, answers: own.length, said: saidIn(own), told: Object.fromEntries(["talk", "transit", "idcard", "bank"].map((k) => [k, own.filter((r) => SAID[k].test(r.body)).map(cell).sort((x, y) => x - y)])), cells: own.map(cell).sort((x, y) => x - y), phones: Object.fromEntries([...phones.values()].filter((p) => p.q[slug]).map((p) => [p.id, p.q[slug]]).sort((x, y) => y[1] - x[1])) }; }).filter((q) => q.answers);
  const list = [...phones.values()].sort((x, y) => y.answers - x.answers || x.id.localeCompare(y.id)).map(({ slugs, week, by, q, ...p }) => {
    // 부모님 폰을 바꾸는 사람이 쓰므로 효도폰 질문에 나온 폰이면 그 편수를 먼저 보여 준다.
    const asks = questions.filter((x) => q[x.slug]), best = asks.find((x) => x.slug === SLUGS[0] && q[x.slug] >= MIN) ?? asks.sort((x, y) => q[y.slug] - q[x.slug])[0], own = rows.filter((r) => r.slug === best.slug && r.phones.includes(p.id));
    const read = own.filter(says), said = own.filter((r) => says(r) === "can").map(cell);
    return { ...p, q, best: { slug: best.slug, n: own.length, hits: own.map(cell).sort((x, y) => x - y), ...(p.talk === "no" ? { read: read.length, can: said.length, said } : {}) }, entity: Object.entries(slugs).sort((x, y) => y[1] - x[1])[0][0] };
  });
  // 옛 원본으로 새 숫자를 덮어쓰지 않는다. 저장소에는 새 주가 있는데 이 컴퓨터의 data/raw 가 옛날 것일 때 생긴다.
  const before = await json(join(ROOT, "data/genrank.json")).catch(() => null);
  if (!rows.length || (before && before.weeks[0] > weeks[0])) { console.error(`받아 둔 답변(${weeks[0] ?? "없음"})이 지금 숫자(${before?.weeks[0]})보다 오래돼 그대로 둡니다.`); process.exit(before ? 0 : 1); }
  // 한 번 쪽을 만든 폰은 답에서 빠져도 남긴다. 가족에게 보낸 주소와 캘린더의 주소가 끊기지 않게 한다.
  const now = new Set(list.map((p) => p.id)), kept = [...Object.entries(special).map(([entity, p]) => ({ ...p, entity })), ...(before?.phones ?? []).filter((p) => p.answers >= MIN || p.keep)];
  for (const p of list) if (before?.phones.some((x) => x.id === p.id && (x.answers >= MIN || x.keep))) p.keep = true;
  for (const { id, ko, kind, flip, os, since, doc, talk, entity } of kept) if (!now.has(id) && kind !== "button") { now.add(id); list.push({ id, ko, kind, flip, os, since, doc, talk, keep: true, answers: 0, q: {}, best: null, entity }); }
  const out = { weeks, asked, answers: rows.length, ais, moved, cited, questions, phones: list };
  await writeFile(join(ROOT, "data/genrank.json"), `${JSON.stringify(out, null, 1)}\n`);
  console.log(`${weeks.join(", ")} 답변 ${rows.length}편, 폰 ${list.length}종, 효도폰 답에서 말한 편수 ${JSON.stringify(questions[0].said)}, 옮기는 법 ${moved.n}편, 출처 ${cited.n}건 중 안내 기관 ${cited.guides}건`);
  if (unread.length) console.log(`원문을 읽고 판정해야 할 답 ${unread.length}편\n${unread.join("\n")}`);
  if (process.argv.includes("--names")) { console.log(list.map((p) => `${p.answers} ${p.id} | ${p.ko} | ${p.kind}`).join("\n")); console.log([...other].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([n, c]) => `${c} ${n}`).join(" / ")); }
}
