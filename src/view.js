// 고른 폰에 따라 바뀌는 글과 목록. 빌드와 브라우저가 같은 함수로 그린다.
import { ITEMS, FROMS, SKIP, askLine, landed, deadline, early, esc, falls, follow, gone, headline, how, isDay, iso, kday, lead, needsBackup, never, nick, noTalk, num, obj, plus, question, stale, subj, to, todo, topic, TALK } from "./rules.js";
import { cube, solid } from "./scene.js";
import { BRANDS, brandOf } from "./brands.js";
import { answerUrl, askedHtml, pickLead, pickOf, pickSource } from "./picks.js";
export const GR = "https://www.genrank.com/ko-kr";
export const askUrl = (slug) => `${GR}/q/${slug}`, brandUrl = (slug) => `${GR}/e/${encodeURIComponent(slug)}`;
export const range = (weeks, short) => { const a = weeks.at(-1).split("-").map(Number), b = weeks[0].split("-").map(Number); return `${short && a[0] === b[0] ? "" : `${a[0]}년 `}${a[1]}월 ${a[2]}일~${b[0] === a[0] ? "" : `${b[0]}년 `}${short && a[1] === b[1] && a[0] === b[0] ? "" : `${b[1]}월 `}${b[2]}일`; };
// AI 답에 나오지 않은 폰을 살 때 고르는 자리. 종류만 알아도 무엇이 떨어지는지는 정해진다.
export const ANY = [{ id: "any-galaxy", ko: "다른 갤럭시", kind: "galaxy", any: 1 }, { id: "any-iphone", ko: "다른 아이폰", kind: "iphone", any: 1 }, { id: "any-android", ko: "다른 안드로이드", kind: "android", any: 1 }];
const known = (data, id) => data.phones.find((p) => p.id === id && p.kind !== "button") ?? ANY.find((p) => p.id === id);
// miss는 주소에 적힌 폰을 찾지 못했다는 뜻이다. 그때는 첫 폰을 보여 주고 그렇게 했다고 알린다.
// ai는 첫 화면에서 고른 AI다. 그 AI가 권한 폰을 보고 있을 때만 남는다.
export const state = (data, fromId, phoneId, done = [], ai = "") => { const from = FROMS.find((f) => f.id === fromId) ?? FROMS[0], hit = known(data, phoneId), phone = hit ?? known(data, data.first), q = data.questions.find((x) => x.slug === phone.best?.slug); return { from, phone: { ...phone, best: q ? { ...phone.best, text: q.text, answers: q.answers } : null }, ask: q ?? data.questions[0], items: follow(from.id, phone), done, marks: done, data, miss: !!phoneId && !hit, pick: picked(data, ai, phone) }; };
const picked = (data, ai, phone) => { const p = ai && pickOf(data, ai); return p && p.phone.id === phone.id ? p : null; };
export const hrefOf = (rel, phone) => (phone.page ? `${rel}phones/${phone.id}/` : `${rel}?to=${phone.id}`);
const out = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}<span class="sr"> (새 창)</span></a>`;
export const date = (w) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8))}일`, weekUrl = (rel, w) => `${rel}weeks/${w}/`;

// 문장 속의 고르는 자리. 누르면 고르는 창(sheet.js)이 열린다.
export const pick = (name, label, now) => `<button class="pick" type="button" data-open="${name}" aria-haspopup="dialog"><span class="sr">${label}: </span><span data-pick="${name}">${esc(now.ko)}</span><svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1.5 1.5 4.5 4.5 4.5-4.5"/></svg></button>`;
export const phoneGroups = (data, now) => { const list = data.phones.filter((p) => p.kind !== "button" && (p.page || p.id === now)); return [["버튼이 있는 폴더폰", (p) => p.flip], ["갤럭시", (p) => p.kind === "galaxy" && !p.flip], ["아이폰", (p) => p.kind === "iphone"], ["그 밖의 안드로이드", (p) => p.kind === "android" && !p.flip]].map(([ko, test]) => ({ ko, list: list.filter(test) })).filter((g) => g.list.length); };
export const h1 = (S) => headline(S.items).map((l) => `<span>${l}</span>`).join(" ");
export const leadHtml = (S) => (S.pick ? pickLead(S) : lead(S.phone, S.items, { weeks: S.data.weeks.length })).map((l) => `<span>${esc(l)}</span>`).join(" ");
export const OLD = ". 그 뒤로 새로 세지 못해 지금 답과 다를 수 있습니다";
// 두 화면 맞대기에서 고른 새 폰을 AI가 얼마나 권했는지
export const whyHtml = (S) => { const b = S.phone.best, q = b && S.data.questions.find((x) => x.slug === b.slug); return q ? `AI 답 ${num(q.answers)}편 중 ${num(b.n)}편이 권한 폰입니다. 출처: ${out(askUrl(q.slug), "GenRank.com")}` : `출처: ${out(askUrl(S.ask.slug), "GenRank.com")}`; };
export const sourceHtml = (S, today) => S.pick ? pickSource(S, today) : `출처: ${out(askUrl(S.ask.slug), `GenRank.com “${S.ask.text}”`)}, <span class="nb">답 ${num(S.ask.answers)}편, ${range(S.data.weeks, true)}</span>${stale(S.data.weeks, today) ? OLD : ""}`;

// 챙길 것 목록
const doc = (S, ids) => { const by = new Map(); for (const id of new Set([ids].flat())) { const d = S.data.docs[id]; by.set(d.by, [...(by.get(d.by) ?? []), out(d.url, d.title)]); } return `<p class="doc">${[...by].map(([who, links]) => `<span>${esc(who)}, ${links.join(", ")}</span>`).join("<br>")}</p>`; };
const icon = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true">${solid(id)}</svg>`;
// 옛 폰에서 챙기라고 한 AI 답. 답 한 편이 종이 한 장이고, 챙기라고 한 답만 색이 찬다.
export const careHtml = (data) => { const { care, weeks, questions } = data, at = new Set(care.at), one = care.one, all = questions.reduce((n, q) => n + q.answers, 0), pay = questions.reduce((n, q) => n + (q.said?.pay ?? 0), 0);
  const sheets = Array.from({ length: all }, (_, i) => (at.has(i) ? `<i class="on">${icon("talk")}</i>` : "<i></i>")).join("");
  return `<section class="band is-care" id="care"><div class="wrap"><h2>옛 폰에서 챙기라고 한 AI 답</h2><p class="zero">${num(care.n)}<small>편 / ${num(care.of)}편</small></p>
<div class="field" role="img" aria-label="답 ${num(all)}편을 종이로 늘어놓은 그림. 챙기라고 한 ${num(care.n)}편만 색이 차 있습니다.">${sheets}</div>
<p class="lead">AI가 ${weeks.length}주 동안 폰을 추천한 답 ${num(care.of)}편을 모두 찾아봤습니다. 카톡 대화, 교통카드, 신분증, 인증서를 새 폰으로 옮기라고 한 답은 ${care.n ? (care.n === 1 ? "한 편뿐입니다" : `${num(care.n)}편입니다`) : "한 편도 없었습니다"}.${one ? ` 그 한 편도 카톡 대화가 “${esc(one.quote)}”된다고만 하고, ${esc(one.gap)}은 빠뜨렸습니다.` : ""}${pay && !care.transit ? ` 새 폰의 삼성페이를 말한 답은 ${num(pay)}편인데, 옛 폰 교통카드에 남은 돈을 챙기라고 한 답은 없었습니다.` : ""}</p>
<p class="source">출처: GenRank.com ${out(`${GR}/c/products-electronics-phones`, `휴대폰 질문 ${questions.length}개`)}의 답, ${range(weeks, true)}${one ? `. 그 한 편은 ${date(one.week)} 주 ${esc(one.ai)}의 ${out(askUrl(one.slug), "효도폰 답")}` : ""}${care.of < all ? `. 원문을 아직 읽지 않은 ${num(all - care.of)}편은 뺐습니다` : ""}</p></div></section>`; };
// 새 폰 화면. 따라온 것과 챙긴 것은 하얗게 차고, 아직 안 챙긴 것은 빈자리로 남는다.
export const slotsHtml = (S) => S.items.map((i) => `<li data-slot="${i.id}" class="${i.s === "stay" || S.done.includes(i.id) ? "is-in" : i.s === "never" ? "is-no" : ""}"><i>${icon(i.id)}</i><span>${i.short ?? i.label}</span></li>`).join("");
export const leftText = (all, left) => (!left ? "모두 챙겼습니다" : left === all ? `${all}가지` : `${all}가지 중 ${left}가지 남음`);
// 떨어지는 것마다, 이 폰을 권한 AI 답이 그것을 챙기라고 했는지 센 편수. 답에 없던 폰이면 효도폰 질문의 답 전체에서 센다.
const told = (S, id, bad) => { const b = S.phone.best, c = b?.care ?? S.ask.care; if (!c || c[id] === undefined) return ""; const who = `${b ? "이 폰을 권한 AI 답" : "효도폰을 추천한 AI 답"}${(bad && b?.can ? b.read < b.n : c.of < (b?.n ?? S.ask.answers)) ? " 가운데 읽은" : ""}`, at = (n) => out(askUrl(b?.slug ?? S.ask.slug), `${who} ${num(n)}편`); return bad && b?.can ? `<p class="told is-bad"><span>${at(b.read)} 중 <b>${num(b.can)}편은 된다고 함</b></span></p>` : `<p class="told"><span>${at(c.of)} 중 <b>${num(c[id])}편이 말함</b></span></p>`; };
// 챙기는 법은 한 문장이 한 줄이다. 첫 줄이 지금 할 일이고 나머지는 덧붙는 조건이다.
const lines = (text) => text.split(/(?<=[다요]\.) /).map((l) => `<span>${esc(l)}</span>`).join(" ");
export function listHtml(S, today = iso(new Date())) {
  const { items, done, marks, phone } = S, tasks = todo(items), no = never(items), stay = items.filter((i) => i.s === "stay"), left = tasks.filter((i) => !done.includes(i.id)).length, move = how(S.from.id, phone);
  const swap = noTalk(items) && S.data.phones.find((p) => p.flip && p.talk === "yes");
  const row = (i, inside, c = "", at = "it") => `<li class="item ${c}" id="${at}-${i.id}">${cube(i.id)}${inside}</li>`;
  const task = (i) => row(i, `<label class="name"><input type="checkbox" value="${i.id}"${marks.includes(i.id) ? " checked" : ""}><span>${i.label}</span></label><div class="more-of">${told(S, i.id)}<p class="save">${lines(i.save)}</p>${i.id === "talk" && needsBackup(items) ? `<p class="backed"${marks.includes("talk") ? "" : " hidden"}><label>백업한 날 <input type="date" name="backed" max="${today}" value="${esc(S.backed ?? "")}"></label></p>` : ""}<details><summary>안 챙기면 어떻게 되나요</summary><p>${esc(i.lost ?? i.why)}</p>${doc(S, i.saveDoc ?? i.doc)}</details></div>`, done.includes(i.id) ? "is-done" : "");
  const lost = (i) => row({ id: i.id }, `<b class="name">${i.id === "talk" ? "카카오톡" : i.label}</b><div class="more-of">${told(S, i.id, i.id === "talk")}<p>${esc(i.why)}</p>${doc(S, i.doc)}</div>`, "is-never", i.save ? "no" : "it");
  return `${no.length ? `<div class="group"><h3>${esc(phone.ko)}에서는 아예 못 씁니다</h3><ul class="items">${no.map(lost).join("")}</ul>${swap ? `<p class="swap">버튼 달린 폴더폰이 꼭 필요하면 ${esc(subj(swap.ko))} 있습니다. 안드로이드 ${swap.os} 폰이고, SK텔레콤이 카카오톡을 쓸 수 있다고 안내합니다. <a href="${S.rel ?? ""}phones/${swap.id}/" data-to="${swap.id}">${esc(to(swap.ko))} 다시 쏟아 보기</a></p>` : ""}</div>` : ""}
<div class="group"><h3>옛 폰이 있을 때 챙겨야 합니다 <span class="left" data-left>${leftText(tasks.length, left)}</span></h3><ul class="items">${tasks.map(task).join("")}</ul></div>
${stay.length ? `<div class="group is-stay"><h3>${esc(move.by)} 옮기면 따라옵니다</h3><p class="step">${esc(move.step)}</p><ul class="stays">${stay.map((i) => `<li id="it-${i.id}"><i class="app">${icon(i.id)}</i><div><b>${i.label}</b>${i.mind ? `<p>${esc(i.mind)}</p><p>${esc(i.spare)}</p>${i.doc.includes("smartTalk") ? `<p><button class="text" type="button" data-from="oldgalaxy">안드로이드 11 이하이거나 잘 모르겠으면 여기를 누르세요</button></p><p class="doc">버전은 옛 폰의 설정 → 휴대전화 정보 → 소프트웨어 정보에 있습니다.</p>` : ""}` : ""}</div></li>`).join("")}</ul>${doc(S, stay.flatMap((i) => i.doc))}</div>` : ""}`;
}
export const dayHtml = (S, day, today, backed) => {
  const known = isDay(backed) && needsBackup(S.items); if (!day && !known) return "날짜를 고르면 옛 폰을 언제까지 갖고 있어야 하는지 알려 드립니다.";
  if (known && early(S.items, day, backed)) return `${kday(backed)}에 백업한 카톡은 <b>${kday(deadline(day, backed))}</b>까지만 남아 새 폰을 받는 날에는 쓸 수 없습니다. <b>${kday(plus(day, -1))} 밤에 다시 백업하고</b> 목록의 ‘백업한 날’을 고치세요.`;
  const come = isDay(day) && day <= today, hold = "<b>옛 폰과 옛 유심을 버리지 마세요.</b>";
  if (!needsBackup(S.items) && come) return noTalk(S.items) ? `옛 폰에서 카톡 대화와 사진을 다 내보냈는지 보고, 다 옮긴 것을 확인할 때까지 ${hold}` : `새 폰에서 카톡 대화가 보이는지 확인하세요. ${deadline(day) < today ? `전날 밤에 해 둔 예비 백업은 ${kday(deadline(day))}까지였습니다.` : `안 보이는데 전날 밤에 예비 백업을 해 두었다면 <b>${kday(deadline(day))}</b>까지 되살릴 수 있습니다.`} 확인할 때까지 ${hold}`;
  if (!needsBackup(S.items)) return `${noTalk(S.items) ? "" : `전날 밤에 카톡을 백업해 두면 <b>${kday(deadline(day))}</b>까지 되살릴 수 있습니다. `}전날 밤에 챙기고, 다 옮긴 것을 확인할 때까지 <b>옛 폰과 옛 유심을 버리지 마세요.</b>`;
  const last = deadline(day, backed), n = Math.round((Date.parse(last) - Date.parse(today)) / 864e5);
  if (n < 0) return `${known ? "카톡 임시 백업은" : "전날 밤에 백업했다면 카톡은"} ${kday(last)}까지였습니다. 새 폰에서 카톡 대화가 보이는지 확인하세요.`;
  const till = n ? `${n}일 남았습니다.` : "오늘이 마지막 날입니다.";
  if (come && !known) return `<span class="case"><b>아직 백업 전이면</b> 새 폰에서 카톡에 로그인하기 전에 지금 옛 폰에서 백업하세요.</span><span class="case"><b>전날 밤에 백업했으면</b> ${kday(last)}까지 되살릴 수 있습니다. ${till} ${SKIP}</span><span class="case">새 폰에서 대화가 보일 때까지 ${hold}</span>`;
  return `${known ? `${kday(backed)}에 백업한 카톡은` : "전날 밤에 백업하면 카톡은"} <b>${kday(last)}</b>까지만 되살릴 수 있습니다. 새 폰에서 대화가 보일 때까지 <b>옛 폰과 옛 유심을 버리지 마세요.</b>${known ? ` ${till}` : ""}${come ? ` ${SKIP}` : ""}`;
};

// “카톡 된다”고 한 답이 실제로 적은 말. 넷만 먼저 보이고 나머지는 눌러서 편다.
const quotes = (b) => { const li = (l) => `<li><q>${esc(l.quote)}</q><span>${esc(l.ai)}, ${date(l.week)} 주</span></li>`, ul = (a) => `<ul class="lines">${a.map(li).join("")}</ul>`, all = b.lines, rest = all.slice(4);
  return `<h3>${all.length === b.can ? "" : "그 가운데 "}${num(all.length)}편은 이렇게 적었습니다</h3>${ul(all.slice(0, 4))}${rest.length ? `<details class="rest"><summary>나머지 ${num(rest.length)}편 보기</summary>${ul(rest)}</details>` : ""}`; };
// GenRank 답변에서 센 근거. 가로는 주, 세로는 AI다. “카톡 된다”가 이어진 주는 위에 줄로 묶는다.
export function proofHtml(S) {
  const { phone, data } = S, q = S.ask; if (phone.any) return `<h2>모델을 고르면 여기에 AI 답이 보입니다</h2><p class="lead">종류만 골라서 어떤 폰인지 아직 모릅니다. AI가 권한 폰 ${num(data.phones.filter((p) => p.page).length)}종 가운데서 고르면, 어느 AI가 몇 주 동안 권했는지 표로 보여 드립니다.</p><p><button class="button is-plain" type="button" data-open="to">모델 고르기</button></p>`;
  const b = phone.best ?? { n: 0, hits: [] }, n = data.ais.length, weeks = data.weeks.map((w, i) => [w, i]).reverse(), said = new Set(b.said), hit = new Set(b.hits), had = new Set(q.cells), bad = noTalk(S.items) && b.can, run = bad && b.run?.n > 1 ? b.run : null;
  const inRun = (w) => run && w >= run.from && w <= run.till, cell = (w, wi, ai) => { const k = wi * n + ai, on = inRun(w) ? " in-run" : ""; return !had.has(k) ? `<td class="is-none${on}"><span class="sr">재지 않음</span></td>` : said.has(k) ? `<td class="is-can${on}"><i>${icon("talk")}</i><span class="sr">카톡도 된다며 권함</span></td>` : hit.has(k) ? `<td class="is-hit${on}"><i></i><span class="sr">권함</span></td>` : `<td class="is-no${on}"><i></i><span class="sr">권하지 않음</span></td>`; };
  const before = weeks.filter(([w]) => run && w < run.from).length, after = weeks.filter(([w]) => run && w > run.till).length;
  return `<h2>${run ? `“카톡도 된다”는 답이 ${run.n}주${after ? " 내리 나왔습니다" : "째 나옵니다"}` : bad ? `“카톡도 된다”고 한 답이 ${num(b.can)}편이었습니다` : `AI 답 ${num(q.answers)}편 중 ${num(b.n)}편이 권했습니다`}</h2>
<p class="lead">GenRank.com이 “${esc(q.text)}”에 ${data.weeks.length}주 동안 모은 답 ${num(q.answers)}편${bad ? ` 가운데 ${num(b.n)}편이 ${esc(obj(phone.ko))} 권했고, ${b.read < b.n ? `원문을 읽은 ${num(b.read)}편 중 ` : "그중 "}${num(b.can)}편이 카톡도 된다고 했습니다.` : `에서 ${esc(obj(phone.ko))} ${b.n ? "찾았습니다" : "찾지 못했습니다"}.`}</p>
<div class="matrix"><table><caption class="sr">AI와 주마다 ${esc(obj(phone.ko))} 권했는지</caption><thead>${run ? `<tr class="run" aria-hidden="true"><td></td>${before ? `<td colspan="${before}"></td>` : ""}<td class="is-run" colspan="${run.n}"><span>${run.n}주 연속</span></td>${after ? `<td colspan="${after}"></td>` : ""}</tr>` : ""}<tr><td></td>${weeks.map(([w], i) => { const m = w.slice(5, 7); return `<th scope="col"><span class="sr">${date(w)} 주</span><small aria-hidden="true"${!i && weeks[1]?.[0].slice(5, 7) !== m ? ' class="is-tight"' : ""}>${i && weeks[i - 1][0].slice(5, 7) === m ? "" : `${Number(m)}월`}</small><span aria-hidden="true">${Number(w.slice(8))}</span></th>`; }).join("")}</tr></thead><tbody>${data.ais.map((a, ai) => `<tr><th scope="row">${esc(a)}</th>${weeks.map(([w, wi]) => cell(w, wi, ai)).join("")}</tr>`).join("")}</tbody></table>
<p class="key" aria-hidden="true">${bad ? `<span class="is-can"><i>${icon("talk")}</i>카톡도 된다며 권함</span>` : ""}<span class="is-hit"><i></i>권함</span><span class="is-no"><i></i>권하지 않음</span><span class="is-none">빈칸은 재지 않은 주</span></p></div>
${bad && b.lines?.length ? quotes(b) : ""}<p class="source">출처: GenRank.com ${out(askUrl(q.slug), "이 질문의 답변")}, ${out(brandUrl(phone.entity), `${phone.ko} 페이지`)}. 날짜는 측정한 주의 첫날입니다.${phone.all > b.n ? ` 다른 질문까지 합치면 답 ${num(data.answers)}편 중 ${num(phone.all)}편에 나옵니다.` : ""}${bad ? ` 원문은 AI(Claude)가 읽고 판정했고, 옮긴 말은 원문과 글자까지 맞춰 봤습니다.` : ""}${noTalk(S.items) && b.read < b.n ? ` 새로 나온 답 ${num(b.n - b.read)}편은 아직 원문을 읽지 않아 “권함”으로만 적었습니다.` : ""}</p>`;
}
// 편수를 누르면 그 폰이 나온 GenRank.com 페이지가 열린다.
const cnt = (p, n, before = "") => `<a class="cnt" href="${esc(brandUrl(p.entity))}" target="_blank" rel="noopener">${before}${num(n)}편<span class="sr">, GenRank.com의 ${esc(p.ko)} 페이지 (새 창)</span></a>`;
// 이번 주 답에서 권한 폰과 지난주 편수. 월요일마다 바뀌므로 다시 와서 볼 것이 생긴다.
// 바로 앞 측정이 한 주 전이면 “지난주”, 건너뛴 주가 있으면 날짜로 부른다.
export const agoOf = (week, prev) => (prev && plus(prev, 7) !== week ? `${date(prev)} 주` : "지난주");
export const others = (S, rel, max = 6) => { const q = S.ask, [week, prev] = S.data.weeks, ago = agoOf(week, prev), list = Object.entries(q.now ?? {}).map(([id, n]) => ({ p: S.data.phones.find((x) => x.id === id), n, was: q.prev?.[id] ?? 0 })).slice(0, max); return `<h3>이번 주 ${nick(q.slug)} 답이 권한 폰</h3><p class="sub">${date(week)} 주 답 ${num(q.cells.filter((k) => k < S.data.ais.length).length)}편</p><ol class="names">${list.map(({ p, n, was }) => `<li>${who(p, rel)}<span class="now">${cnt(p, n)}<small>${was ? (was === n ? `${ago}와 같음` : `${ago} ${num(was)}편`) : `${ago}엔 없음`}</small></span></li>`).join("")}</ol><p class="more"><a href="${weekUrl(rel, week)}">이번 주에 바뀐 것</a><a href="${rel}questions/${q.slug}/">${S.data.weeks.length}주 동안 ${nick(q.slug)} 답에 나온 ${num(Object.keys(q.phones).length)}종</a></p><p class="source">출처: ${out(askUrl(q.slug), "GenRank.com")}. “${esc(q.text)}” 한 질문만 센 편수입니다.</p>`; };
// 폰마다 떨어지는 것을 이름으로 적는다.
export const minis = (fromId, p) => { if (p.kind === "button") return '<span class="res is-unsure">카톡 확인 못 함</span>'; const items = falls(follow(fromId, p)), dead = noTalk(items); return `<span class="res"><b>${dead ? "카톡 안 깔림" : `${items.length}가지 떨어짐`}</b><span>${items.filter((i) => !dead || !i.id.startsWith("talk")).map((i) => i.short ?? i.label).join(", ")}</span></span>`; };
const who = (p, rel) => (p.kind === "button" ? `<span class="who">${esc(p.ko)}</span>` : `<a class="who" href="${hrefOf(rel, p)}" data-to="${p.id}">${esc(p.ko)}</a>`);
export const rowsHtml = (list, q, from, rel) => `<ol class="rows">${list.map(({ p, n }) => `<li>${who(p, rel)}${q ? `${cnt(p, n, `${num(q.answers)}편 중 `)}` : ""}${minis(from.id, p)}</li>`).join("")}</ol>`;
// 질문 쪽에서는 떨어지는 것이 같은 폰끼리 묶는다. 카톡이 안 깔리는 폰이 맨 앞이다.
export function groupsHtml(list, q, from, rel) {
  const by = new Map();
  for (const x of list) { const items = x.p.kind === "button" ? null : falls(follow(from.id, x.p)), dead = !!items && noTalk(items), key = !items ? "?" : `${dead}${items.map((i) => i.id)}`; if (!by.has(key)) by.set(key, { items, dead, list: [] }); by.get(key).list.push(x); }
  const rank = (g) => (!g.items ? 0 : g.dead ? 100 : g.items.length);
  return `<div class="groups">${[...by.values()].sort((a, b) => rank(b) - rank(a)).map((g) => `<section><div><h3>${!g.items ? "카톡이 되는지 확인하지 못했습니다" : g.dead ? "카톡이 안 깔립니다" : `${g.items.length}가지가 떨어집니다`}</h3>${g.items ? `<ul class="drops">${g.items.map((i) => `<li>${cube(i.id)}${i.short ?? i.label}</li>`).join("")}</ul>` : ""}</div><ol class="names">${g.list.map(({ p, n }) => `<li>${who(p, rel)}${cnt(p, n)}</li>`).join("")}</ol></section>`).join("")}</div>`;
}
// 두 주를 견줘 새로 나온 폰, 빠진 폰, 늘고 준 폰을 가른다.
export const changes = (w, prev, data) => { const get = (id) => data.phones.find((p) => p.id === id), rows = [...new Set([...Object.keys(w.phones), ...Object.keys(prev?.phones ?? {})])].map((id) => ({ p: get(id), n: w.phones[id] ?? 0, was: prev?.phones[id] ?? 0 })).filter((x) => x.p), by = (test) => rows.filter(test).sort((a, b) => Math.abs(b.n - b.was) - Math.abs(a.n - a.was) || b.n - a.n); return { fresh: by((x) => x.n && !x.was), gone: by((x) => !x.n && x.was), up: by((x) => x.was && x.n > x.was), down: by((x) => x.n && x.n < x.was), same: by((x) => x.n && x.n === x.was) }; };
export const moveHtml = (list, rel, none, ago = "지난주") => (list.length ? `<ol class="names">${list.map(({ p, n, was }) => `<li>${who(p, rel)}<span class="now">${cnt(p, n)}${was ? `<small>${ago} ${num(was)}편</small>` : ""}</span></li>`).join("")}</ol>` : `<p class="none">${none}</p>`);
// 주마다 몇 편인지 막대로 그린다. 왼쪽이 오래된 주, 오른쪽이 이번 주다.
export const trendHtml = (weeks, list, all, label) => `<ol class="trend" aria-label="${esc(label)}">${weeks.map((w, i) => ({ w, n: list[i], of: all[i] })).reverse().map(({ w, n, of }, i, a) => `<li${i === a.length - 1 ? ' class="is-now"' : ""}><b>${num(n)}</b><svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true"><rect y="${Math.round(100 - (n / of) * 100)}" width="10" height="${Math.round((n / of) * 100)}"/></svg><span><span class="sr">${date(w)} 주, 답 ${of}편 중 ${n}편</span><span class="when-is" aria-hidden="true"><i>${i === 0 || a[i - 1].w.slice(5, 7) !== w.slice(5, 7) ? `${Number(w.slice(5, 7))}월` : ""}</i>${Number(w.slice(8))}</span></span></li>`).join("")}</ol>`;
// 다시 온 사람에게 먼저 보이는 줄. 받는 날이 남았으면 날짜를, 그사이 새 주의 답이 나왔으면 무엇이 바뀌었는지를 말한다.
const inWeek = (S, i) => (i < 0 || !S.phone.best ? 0 : S.phone.best.hits.filter((k) => Math.floor(k / S.data.ais.length) === i).length);
export function backHtml(S, { was, day, today, rel, lost }) {
  const tasks = todo(S.items), left = tasks.filter((i) => !S.done.includes(i.id)).length, [week] = S.data.weeks, rest = left === tasks.length ? `챙길 것 ${left}가지` : left ? `챙길 것 ${left}가지 남음` : "모두 챙겼습니다", go = '<a href="#list">이어서 챙기기</a>', line = (a, b, link) => `<p><b>${a}</b><span>${b}</span></p>${link}`;
  if (lost) return line("지난번에 고른 폰은 요즘 답에 없습니다", `대신 ${esc(obj(S.phone.ko))} 보여 드립니다`, `<a href="${rel}phones/">폰 찾기</a>`);
  if (isDay(day) && day >= today) { const n = Math.round((Date.parse(day) - Date.parse(today)) / 864e5); return line(n ? `새 폰 받는 날까지 ${n}일` : "오늘 새 폰을 받습니다", `${esc(S.phone.ko)}, ${rest}`, go); }
  if (was && was < week) { const now = inWeek(S, 0), then = inWeek(S, S.data.weeks.indexOf(was)); return line(`${date(week)} 주의 답이 새로 나왔습니다`, S.data.weeks.includes(was) && (now || then) ? `${esc(obj(S.phone.ko))} 권한 답 ${then}편 → ${now}편` : `지난번에는 ${date(was)} 주까지 보셨습니다`, `<a href="${rel}weeks/">바뀐 것 보기</a>`); }
  const next = plus(week, 8); return line(`지난번에 고른 ${esc(S.phone.ko)}`, next > today ? `${rest}, 새 답은 ${date(next)}` : rest, go);
}
export const tableHtml = (phone) => { const from = FROMS.filter((x) => x.id !== "oldgalaxy" || phone.kind === "galaxy"); return `<div class="proof is-wide"><table><thead><tr><td></td>${from.map((x) => `<th scope="col">${x.ko.replace("LG 등 ", "")}에서</th>`).join("")}</tr></thead><tbody>${ITEMS.map((it, i) => `<tr><th scope="row">${it.label}</th>${from.map((x) => { const r = follow(x.id, phone)[i]; return r.s === "stay" ? '<td class="is-hit"><span class="mark">따라옴</span></td>' : r.s === "never" ? '<td class="is-lost"><span class="mark">못 씀</span></td>' : '<td class="is-lost"><span class="mark">챙겨야 함</span></td>'; }).join("")}</tr>`).join("")}</tbody></table></div>`; };
// 고르는 “갤럭시”는 안드로이드 12 이상이 기준이다. 목록만 보는 사람도 알 수 있게 적는다.
export const baseNote = (from) => (from.id === "galaxy" ? "안드로이드 12 이상인 갤럭시가 기준입니다. 그보다 오래된 갤럭시는 새 갤럭시로 바꿔도 카톡 대화와 사진이 떨어집니다." : "");
export { answerUrl, askedHtml, pickOf };
export { BRANDS, brandOf, FROMS, ITEMS, landed, question, esc, num, to, topic, subj, obj, askLine, headline, falls, gone, todo, never, noTalk, follow, plus, iso, kday };
