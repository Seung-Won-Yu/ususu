// AI마다 효도폰을 물었을 때의 답. 첫 화면의 AI 줄, 쏟을 폰, 주마다 맨 먼저 말한 폰의 표를 그린다. 모두 GenRank API의 답에서 센다(data.picks).
import { TALK, esc, falls, kday, noTalk, num, obj, stale, subj, topic } from "./rules.js";
const GR = "https://www.genrank.com/ko-kr", out = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}<span class="sr"> (새 창)</span></a>`;
const date = (w) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8))}일`;
// GenRank.com 질문 쪽에서 AI마다 받은 답이 그대로 보이는 자리
export const answerUrl = (slug) => `${GR}/q/${slug}#model-answers`;
export const tag = (p) => p.ko.replace(/^갤럭시 /, "");
const find = (data, id) => data.phones.find((p) => p.id === id);
// 만든 회사가 수리까지 끝낸 폰, 카톡이 안 깔리는 폰
export const ended = (p) => !!p?.ended, dead = (p) => ended(p) || p?.talk === "no";

// 효도폰 질문의 답이 있는 가장 새 주. 다른 질문만 먼저 재진 주가 있어도 첫 화면의 AI 줄이 비지 않는다.
const recent = (data) => Math.max(0, data.weeks.findIndex((_, i) => data.picks.ais.some((a) => a.weeks[i])));
// 그 AI의 가장 새 답에서 쏟아 볼 폰. 카톡이 되는지조차 확인하지 못한 버튼폰을 먼저 말했으면 그다음 폰을 쓰고, 건너뛴 폰(skip)을 알린다.
export function pickOf(data, id) {
  const ai = data.picks.ais.find((a) => a.id === id); if (!ai) return null;
  for (const [i, list] of ai.weeks.entries()) { const all = (list ?? []).map((x) => find(data, x)).filter(Boolean), phone = all.find((p) => p.kind !== "button"); if (phone) return { ai, week: data.weeks[i], phone, skip: all[0] === phone ? null : all[0], now: i === recent(data) ? ai.now : null }; }
  return null;
}
export const live = (data) => { const n = recent(data); return data.picks.ais.filter((a) => a.weeks[n]).map((a) => pickOf(data, a.id)).filter((x) => x && x.week === data.weeks[n]); };
// 처음 여는 답: 카톡이 안 깔리는 폰을 권한 AI. 그런 AI가 없는 주에는 맨 앞의 AI.
export const opening = (data) => { const all = live(data); return all.find((x) => x.phone.talk === "no") ?? all[0]; };

// 첫 화면 맨 위. 질문 하나와 AI마다 권한 폰. 누르면 그 폰으로 다시 쏟아진다.
export function askedHtml(S, rel) {
  const all = live(S.data); if (!all.length) return "";
  return `<div class="asks"><p class="asked"><b>“${esc(S.data.questions[0].text)}”</b> <span>AI ${all.length}곳의 답, 누르면 그 폰으로 쏟습니다</span></p><ul class="ais">${all.map(({ ai, phone }) => `<li><a href="${rel}ai/${ai.id}/" data-ai="${ai.id}"${S.pick?.ai.id === ai.id ? ' aria-current="true"' : ""}><span>${esc(ai.ko)}</span><b${phone.talk === "no" ? ' class="is-gone"' : ""}>${esc(phone.ko)}${phone.talk === "no" ? '<span class="sr">, 카톡 안 깔림</span>' : ""}</b></a></li>`).join("")}</ul></div>`;
}
// 그 AI의 답과 실제가 어떻게 다른지 두 문장으로 말한다.
export function pickLead({ pick, phone, items }) {
  const { ai, now, skip } = pick, who = topic(ai.ko), fell = falls(items), skipped = skip ? [ended(skip) ? `${who} ${obj(skip.ko)} 먼저 말했지만, LG전자가 2025년 6월에 휴대폰 수리까지 끝내 그다음 폰으로 쏟았습니다.` : `${who} ${obj(skip.ko)} 먼저 말했지만, 카톡이 되는지 확인하지 못해 그다음 폰으로 쏟았습니다.`] : [];
  if (noTalk(items)) return [now?.quote ? `${who} “${now.quote}”라고 답했습니다.` : "", `${now?.quote ? "하지만 이" : "이"} 폰은 안드로이드 ${phone.os}이고, 카톡은 ${TALK}부터 됩니다.`, ...skipped].filter(Boolean);
  const names = (list) => list.map((i) => i.short ?? i.label).join(", "), told = now?.read ? fell.filter((i) => now.keeps.includes(i.id)) : null, last = names(fell);
  return [`${last}${told ? (told.length ? `. ${topic(ai.ko)} 그중 ${names(told)}만 챙기라고 했습니다.` : `. ${ai.ko}의 답에는 챙기라는 말이 없었습니다.`) : "입니다."}`, ...skipped];
}
// 새 주의 답은 원문을 읽고 판정을 적기(data/reviewed.json) 전까지 읽지 않은 답이다. 카톡이 안 깔리는 폰이면 카톡을 뭐라고 했는지(says)까지 읽어야 한다.
const unread = ({ now, phone }) => !!now && (!now.read || (phone.talk === "no" && !now.says));
export const pickSource = ({ pick, data }, today) => `출처: ${out(answerUrl(data.picks.slug), `GenRank.com의 ${pick.ai.name} 답`)}, <span class="nb">${date(pick.week)} 주</span>${unread(pick) ? ". 이 답은 아직 원문을 읽지 않아, 카톡과 챙길 것을 뭐라고 했는지 모릅니다" : ""}${stale(data.weeks, today) ? ". 그 뒤로 새로 받지 못해 지금 답과 다를 수 있습니다" : ""}`;

// 주마다 맨 먼저 말한 폰. 줄이 AI, 칸이 주다. 수리가 끝났거나 카톡이 안 깔리는 폰만 노랗다.
const cellOf = (data, a, i, rel) => {
  const list = a.weeks[i], p = list?.[0] && find(data, list[0]); if (!list) return '<td class="is-none"><span class="sr">재지 않음</span></td>';
  if (!p || a.vague.includes(i)) return `<td class="is-vague"><span aria-hidden="true">${list.length ? "폴더폰" : "없음"}</span><span class="sr">${list.length ? "어느 폴더폰인지 알 수 없음" : "폰 이름 없음"}</span></td>`;
  return `<td class="${dead(p) ? "is-bad" : "is-ok"}">${p.kind === "button" ? `<span>${esc(tag(p))}</span>` : `<a href="${p.page ? `${rel}phones/${p.id}/` : `${rel}?to=${p.id}`}" data-to="${p.id}">${esc(tag(p))}</a>`}</td>`;
};
export const boardHtml = (data, rel, { all = false } = {}) => { const weeks = data.weeks.map((w, i) => [w, i]).reverse(), ais = data.picks.ais.filter((a) => all || a.weeks[recent(data)]);
  return `<div class="board"><div class="slide" data-slide tabindex="0" role="region" aria-label="AI마다 주별로 맨 먼저 말한 폰"><table><caption class="sr">AI마다 주별로 맨 먼저 말한 폰</caption><thead><tr><td></td>${weeks.map(([w], n) => `<th scope="col"><span class="sr">${date(w)} 주</span><span aria-hidden="true">${!n || weeks[n - 1][0].slice(5, 7) !== w.slice(5, 7) ? `<i>${Number(w.slice(5, 7))}월</i> ` : ""}${Number(w.slice(8))}일</span></th>`).join("")}</tr></thead><tbody>${ais.map((a) => `<tr><th scope="row"><a href="${rel}ai/${a.id}/">${esc(a.ko)}</a></th>${weeks.map(([, i]) => cellOf(data, a, i, rel)).join("")}</tr>`).join("")}</tbody></table></div><p class="key"><span class="is-bad"><i></i>수리가 끝났거나 카톡이 안 깔리는 폰</span> <span>칸은 답에서 맨 먼저 이름을 댄 폰입니다. 1순위로 추천했다는 뜻은 아닙니다.</span></p></div>`; };
// 만든 회사가 수리를 끝낸 폰을 가장 자주 먼저 말한 AI
export const oldest = (data) => data.picks.ais.map((a) => { const at = a.weeks.map((l, i) => (l?.length && !a.vague.includes(i) ? find(data, l[0]) : null)); return { a, n: at.filter(ended).length, of: at.filter(Boolean).length }; }).sort((x, y) => y.n - x.n)[0];
export const boardHead = (data) => { const top = oldest(data); return top?.n > 2 ? `${subj(top.a.ko)} 맨 먼저 말한 폰, ${top.of}주 중 ${top.n}주는 수리도 끝난 폰` : "같은 질문인데 매주 다른 폰"; };
export const boardLead = (data) => { const { picks } = data, top = oldest(data); return [top?.n > 2 ? "LG전자는 2021년에 휴대폰 사업을 접고 2025년 6월 30일에 수리까지 끝냈습니다." : "", `같은 AI에게 일주일 뒤 다시 물었을 때 맨 먼저 말한 폰이 그대로인 적은 ${num(picks.pairs)}번 중 ${num(picks.same)}번입니다.`].filter(Boolean).map((l) => `<span>${l}</span>`).join(" "); };
export const boardSource = (data) => { const lg = data.docs.lgEnd; return `출처: ${out(answerUrl(data.picks.slug), "GenRank.com 효도폰 질문의 AI별 답변")}, ${date(data.weeks.at(-1))}~${date(data.weeks[0])}. ${esc(lg.by)}, ${out(lg.url, lg.title)}`; };

// AI 하나의 답을 주마다 말한 차례대로 늘어놓는다.
export const storyHtml = (data, a, rel) => `<ol class="story">${a.weeks.map((list, i) => { const phones = (list ?? []).map((id) => find(data, id)).filter(Boolean); return `<li><b>${date(data.weeks[i])}</b>${!list ? '<p class="none">재지 않은 주입니다</p>' : !phones.length ? '<p class="none">폰 이름을 말하지 않았습니다</p>' : `<ol>${phones.map((p) => `<li${dead(p) ? ' class="is-bad"' : ""}>${p.kind === "button" ? `<span>${esc(p.ko)}</span>` : `<a href="${p.page ? `${rel}phones/${p.id}/` : `${rel}?to=${p.id}`}">${esc(p.ko)}</a>`}</li>`).join("")}</ol>`}</li>`; }).join("")}</ol>`;
export { date as weekDate, kday };
