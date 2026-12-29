// 고른 폰에 따라 바뀌는 글과 목록. 빌드와 브라우저가 같은 함수로 그린다.
import { ITEMS, FROMS, SKIP, askLine, deadline, early, esc, falls, follow, gone, headline, how, isDay, iso, kday, lead, needsBackup, never, noTalk, num, obj, plus, question, stale, subj, to, todo, topic, TALK } from "./rules.js";
import { cube, solid } from "./scene.js";
export const GR = "https://www.genrank.com/ko-kr";
export const askUrl = (slug) => `${GR}/q/${slug}`, brandUrl = (slug) => `${GR}/e/${encodeURIComponent(slug)}`;
export const range = (weeks, short) => { const a = weeks.at(-1).split("-").map(Number), b = weeks[0].split("-").map(Number); return `${short && a[0] === b[0] ? "" : `${a[0]}년 `}${a[1]}월 ${a[2]}일~${b[0] === a[0] ? "" : `${b[0]}년 `}${short && a[1] === b[1] && a[0] === b[0] ? "" : `${b[1]}월 `}${b[2]}일`; };
export const state = (data, fromId, phoneId, done = []) => { const from = FROMS.find((f) => f.id === fromId) ?? FROMS[0], phone = data.phones.find((p) => p.id === phoneId && p.kind !== "button") ?? data.phones.find((p) => p.id === data.first), q = data.questions.find((x) => x.slug === phone.best?.slug); return { from, phone: { ...phone, best: q ? { ...phone.best, text: q.text, answers: q.answers, unsaid: q.said } : null }, ask: q ?? data.questions[0], items: follow(from.id, phone), done, marks: done, data }; };
export const hrefOf = (rel, phone) => (phone.page ? `${rel}phones/${phone.id}/` : `${rel}?to=${phone.id}`);
const out = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}<span class="sr"> (새 창)</span></a>`;

export const pick = (name, label, groups, value) => { const all = groups.flatMap((g) => g.list), now = all.find((o) => o.id === value); return `<span class="pick"><span data-pick="${name}">${esc(now.ko)}</span><svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1.5 1.5 4.5 4.5 4.5-4.5"/></svg><select name="${name}" aria-label="${label}">${groups.map((g) => { const list = g.list.map((o) => `<option value="${o.id}"${o.id === value ? " selected" : ""}>${esc(o.opt ?? o.ko)}</option>`).join(""); return g.ko ? `<optgroup label="${g.ko}">${list}</optgroup>` : list; }).join("")}</select></span>`; };
export const phoneGroups = (data, now) => { const list = data.phones.filter((p) => p.kind !== "button" && (p.page || p.id === now)); return [["버튼이 있는 폴더폰", (p) => p.flip], ["갤럭시", (p) => p.kind === "galaxy" && !p.flip], ["아이폰", (p) => p.kind === "iphone"], ["그 밖의 안드로이드", (p) => p.kind === "android" && !p.flip]].map(([ko, test]) => ({ ko, list: list.filter(test) })).filter((g) => g.list.length); };
export const h1 = (S) => headline(S.items).map((l) => `<span>${l}</span>`).join(" ");
export const leadHtml = (S) => lead(S.phone, S.items, { weeks: S.data.weeks.length }).map((l) => `<span>${esc(l)}</span>`).join(" ");
export const OLD = ". 그 뒤로 새로 세지 못해 지금 답과 다를 수 있습니다";
export const sourceHtml = (S, today) => `출처: ${out(askUrl(S.ask.slug), `GenRank.com “${S.ask.text}”`)}, <span class="nb">AI ${S.data.ais.length}곳, ${range(S.data.weeks, true)}</span>${stale(S.data.weeks, today) ? OLD : ""}`;

// 챙길 것 목록
const doc = (S, ids) => { const by = new Map(); for (const id of new Set([ids].flat())) { const d = S.data.docs[id]; by.set(d.by, [...(by.get(d.by) ?? []), out(d.url, d.title)]); } return `<p class="doc">${[...by].map(([who, links]) => `<span>${esc(who)}, ${links.join(", ")}</span>`).join("<br>")}</p>`; };
// AI가 말하지 않은 것. 답 한 편이 종이 한 장이고, 종이마다 네 가지를 말했는지 칸으로 보여 준다. 낱말이 모두 나온 주에는 뺀다.
const FOUR = ITEMS.filter((i) => ["talk", "transit", "idcard", "bank"].includes(i.id)), icon = (id) => `<svg viewBox="0 0 24 24">${solid(id)}</svg>`, word = (i) => (i.id === "talk" ? "카톡" : (i.short ?? i.label));
export const omitHtml = (data) => { const { moved, questions, weeks, ais } = data, q = questions[0]; if (!q.said || FOUR.every((i) => q.said[i.id] === q.answers)) return "";
  const low = Math.min(...FOUR.map((i) => q.said[i.id])), least = FOUR.filter((i) => q.said[i.id] === low), more = FOUR.filter((i) => q.said[i.id] > low), had = new Set(q.cells);
  const read = moved.of < questions.reduce((n, x) => n + x.answers, 0) ? `원문을 읽은 휴대폰 답 ${num(moved.of)}편` : `휴대폰 답 ${num(moved.of)}편`;
  const sheet = (k) => (had.has(k) ? `<li>${FOUR.map((i) => `<i${q.told?.[i.id]?.includes(k) ? ' class="on"' : ""}>${icon(i.id)}</i>`).join("")}</li>` : '<li class="is-none"></li>');
  return `<section class="band is-omit" id="omit"><div class="wrap"><div><h2>${esc(obj(least.map(word).join(", ")))} 말한 AI 답</h2><p class="zero">${num(low)}<small>편</small></p>
<p class="lead">효도폰을 추천한 답 ${num(q.answers)}편을 모두 찾아봤습니다. ${more.length ? `${more.map((i) => `${topic(word(i))} ${num(q.said[i.id])}편`).join(", ")}이 말했습니다. ` : ""}${moved.n ? "" : `대화를 새 폰으로 옮기는 법은 ${read} 어디에도 없었습니다.`}</p>
<p class="source">출처: GenRank.com ${out(askUrl(q.slug), "효도폰 질문")}, ${out(`${GR}/c/products-electronics-phones`, "휴대폰 질문 모음")}, <span class="nb">${range(weeks, true)}</span></p></div>
<div class="sheets" aria-hidden="true"><div>${ais.map((a, ai) => `<div><b>${esc(a)}</b><ul>${weeks.map((_, wi) => sheet(wi * ais.length + ai)).join("")}</ul></div>`).join("")}</div><p>종이 한 장이 답 한 편입니다. ${FOUR.map((i) => `<span>${icon(i.id)}${word(i)}</span>`).join(" ")}</p></div></div></section>`; };
// 새 폰 화면. 따라온 것과 챙긴 것은 하얗게 차고, 아직 안 챙긴 것은 빈자리로 남는다.
export const slotsHtml = (S) => S.items.map((i) => `<li data-slot="${i.id}" class="${i.s === "stay" || S.done.includes(i.id) ? "is-in" : i.s === "never" ? "is-no" : ""}"><i>${icon(i.id)}</i><span>${i.short ?? i.label}</span></li>`).join("");
export const leftText = (all, left) => (left ? `${all}가지 중 ${left}가지 남음` : "모두 챙겼습니다");
export function listHtml(S, today = iso(new Date())) {
  const { items, done, marks, phone } = S, tasks = todo(items), no = never(items), stay = items.filter((i) => i.s === "stay"), left = tasks.filter((i) => !done.includes(i.id)).length, move = how(S.from.id, phone);
  const swap = noTalk(items) && S.data.phones.find((p) => p.flip && p.talk === "yes");
  const row = (i, inside, c = "", at = "it") => `<li class="item ${c}" id="${at}-${i.id}">${cube(i.id)}<div>${inside}</div></li>`;
  const task = (i) => row(i, `<label class="name"><input type="checkbox" value="${i.id}"${marks.includes(i.id) ? " checked" : ""}><span>${i.label}</span></label><p class="save">${esc(i.save)}</p>${i.id === "talk" && needsBackup(items) ? `<p class="backed"${marks.includes("talk") ? "" : " hidden"}><label>백업한 날 <input type="date" name="backed" max="${today}" value="${esc(S.backed ?? "")}"></label></p>` : ""}<details><summary>안 챙기면 어떻게 되나요</summary><p>${esc(i.lost ?? i.why)}</p>${doc(S, i.saveDoc ?? i.doc)}</details>`, done.includes(i.id) ? "is-done" : "");
  const lost = (i) => row({ id: i.id }, `<b class="name">${i.id === "talk" ? "카카오톡" : i.label}</b><p>${esc(i.why)}</p>${doc(S, i.doc)}`, "is-never", i.save ? "no" : "it");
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

// GenRank 답변에서 센 근거. 가로는 주, 세로는 AI다.
export function proofHtml(S) {
  const { phone, data } = S, q = S.ask, b = phone.best ?? { n: 0, hits: [] }, n = data.ais.length, weeks = data.weeks.map((w, i) => [w, i]).reverse(), said = new Set(b.said), hit = new Set(b.hits), had = new Set(q.cells);
  const cell = (wi, ai) => { const k = wi * n + ai; return !had.has(k) ? '<td class="is-none">답 없음</td>' : said.has(k) ? '<td class="is-can"><span class="mark">카톡 된다</span></td>' : hit.has(k) ? '<td class="is-hit"><span class="mark">권함</span></td>' : '<td><span class="sr">권하지 않음</span></td>'; };
  const talk = noTalk(S.items);
  return `<h2>${talk && b.can ? `“카톡도 된다”고 한 답이 ${num(b.can)}편이었습니다` : `AI 답 ${num(q.answers)}편 중 ${num(b.n)}편이 권했습니다`}</h2>
<p class="lead">GenRank.com은 같은 질문을 AI ${n}곳에 매주 묻고 답을 모읍니다. “${esc(q.text)}”의 답에서 ${esc(obj(phone.ko))} ${b.n ? "찾았습니다" : "찾지 못했습니다"}.${talk && b.can ? ` <b>${esc(topic(phone.ko))} 안드로이드 ${phone.os}이고, 카톡은 안드로이드 ${TALK}부터 깔립니다.</b>` : ""}</p>
<div class="proof"><table><caption class="sr">AI와 주마다 ${esc(obj(phone.ko))} 권했는지</caption><thead><tr><td></td>${weeks.map(([w]) => `<th scope="col">${Number(w.slice(5, 7))}월 ${Number(w.slice(8))}일</th>`).join("")}</tr></thead><tbody>${data.ais.map((a, ai) => `<tr><th scope="row">${esc(a)}</th>${weeks.map(([, wi]) => cell(wi, ai)).join("")}</tr>`).join("")}</tbody></table></div>
<p class="source">출처: GenRank.com ${out(askUrl(q.slug), "이 질문의 답변")}, ${out(brandUrl(phone.entity), `${phone.ko} 페이지`)}. 날짜는 측정한 주의 첫날입니다.${talk && b.read < b.n ? ` 새로 나온 답 ${num(b.n - b.read)}편은 아직 원문을 읽지 않아 “권함”으로만 적었습니다.` : ""}</p>`;
}
// 편수를 누르면 그 폰이 나온 GenRank.com 페이지가 열린다.
const cnt = (p, n, before = "") => `<a class="cnt" href="${esc(brandUrl(p.entity))}" target="_blank" rel="noopener">${before}${num(n)}편<span class="sr">, GenRank.com의 ${esc(p.ko)} 페이지 (새 창)</span></a>`;
export const others = (S, rel, max = 6) => { const q = S.ask, list = Object.entries(q.phones).map(([id, n]) => ({ p: S.data.phones.find((x) => x.id === id), n })).filter((x) => x.p.id !== S.phone.id).slice(0, max); return `<h3>같은 질문에 AI가 권한 다른 폰</h3><ol class="names">${list.map(({ p, n }) => `<li>${who(p, rel)}${cnt(p, n)}</li>`).join("")}</ol><p class="more"><a href="${rel}questions/${q.slug}/">${num(Object.keys(q.phones).length)}종 모두 보기</a></p><p class="source">답 ${num(q.answers)}편에서 그 폰이 나온 편수입니다. 출처: ${out(askUrl(q.slug), "GenRank.com")}, ${range(S.data.weeks, true)}</p>`; };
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
export const tableHtml = (phone) => { const from = FROMS.filter((x) => x.id !== "oldgalaxy" || phone.kind === "galaxy"); return `<div class="proof is-wide"><table><thead><tr><td></td>${from.map((x) => `<th scope="col">${x.ko.replace("LG 등 ", "")}에서</th>`).join("")}</tr></thead><tbody>${ITEMS.map((it, i) => `<tr><th scope="row">${it.label}</th>${from.map((x) => { const r = follow(x.id, phone)[i]; return r.s === "stay" ? '<td class="is-hit"><span class="mark">따라옴</span></td>' : r.s === "never" ? '<td class="is-lost"><span class="mark">못 씀</span></td>' : '<td class="is-lost"><span class="mark">챙겨야 함</span></td>'; }).join("")}</tr>`).join("")}</tbody></table></div>`; };
// 고르는 “갤럭시”는 안드로이드 12 이상이 기준이다. 목록만 보는 사람도 알 수 있게 적는다.
export const baseNote = (from) => (from.id === "galaxy" ? "안드로이드 12 이상인 갤럭시가 기준입니다. 그보다 오래된 갤럭시는 새 갤럭시로 바꿔도 카톡 대화와 사진이 떨어집니다." : "");
export { FROMS, ITEMS, question, esc, num, to, topic, subj, obj, askLine, headline, falls, gone, todo, never, noTalk, follow, plus, iso, kday };
