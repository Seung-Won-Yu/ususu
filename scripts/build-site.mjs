// data/*.json 으로 dist/ 에 정적 사이트를 만든다. SITE_URL, REPO_URL 환경 변수로 기준 주소를 바꾼다.
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as V from "../src/view.js";
import * as P from "../src/picks.js"; import { aiOf } from "../src/ais.js";
import { sentence, nick as nickOf, topic, to, obj, subj, num, esc } from "../src/rules.js";
import { still } from "../src/scene.js";
import { META, NAME, head } from "./meta.mjs";
import { qrSvg } from "../src/qr.js";
import { glyph } from "../src/glyphs.js";
const ROOT = fileURLToPath(new URL("..", import.meta.url)), DIST = join(ROOT, "dist"), json = async (f) => JSON.parse(await readFile(join(ROOT, "data", f), "utf8"));
const SITE = (process.env.SITE_URL ?? "http://localhost:4173").replace(/\/$/, ""), REPO = process.env.REPO_URL ?? "", MIN = 3;
const gr = await json("genrank.json"), guide = await json("guide.json"), asked = await json("asked.json");
// 우수수가 권하는 질문을 AI에게 직접 물어본 기록. 낱말이 나온 답을 센다.
const tried = (id) => asked.sets.find((x) => x.id === id).answers, heard = (id, ...res) => tried(id).filter((t) => res.every((re) => re.test(t))).length, THREE = [/교통카드|티머니/, /신분증/, /인증서/], TERM = /14일|2주/, DRIVE = /(구글|Google) ?드라이브/;
const data = { weeks: gr.weeks, ais: gr.ais, answers: gr.answers, care: gr.care, picks: gr.picks, questions: gr.questions, docs: guide.docs, phones: gr.phones.map(({ week, answers, doc, keep, ...p }) => ({ ...p, all: answers, ...(doc === "lg" ? { ended: 1 } : {}), ...(p.kind !== "button" && (answers >= MIN || p.talk || keep) ? { page: 1 } : {}) })) };
// 처음 보여 줄 답: 이번 주에 카톡이 안 깔리는 폰을 권한 AI의 답. 그런 AI가 없는 주에는 맨 앞 AI의 답이다.
// 그 질문에 답한 AI의 수. 모델 판번호가 바뀐 것은 같은 AI로 센다.
const botsOf = (q) => new Set(q.cells.map((k) => aiOf(gr.ais[k % gr.ais.length]).id)).size;
const first = P.opening(data) ?? { phone: data.phones.find((p) => p.kind !== "button") }; Object.assign(data, { first: first.phone.id, ai: first.ai?.id ?? "" });
// all은 질문 다섯 개를 합친 편수, best.n은 질문 하나에서 센 편수다. 화면에는 어느 쪽인지 늘 함께 적는다.
const phones = data.phones.map((p) => ({ ...p, answers: p.all })), byKind = (test) => phones.filter((p) => p.answers && test(p));
const day = (d) => { const [y, m, n] = d.split("-").map(Number); return `${y}년 ${m}월 ${n}일`; }, out = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}<span class="sr"> (새 창)</span></a>`;
const MARK = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#0f4636"/><rect x="11" y="9" width="20" height="20" rx="5" fill="#fff"/><rect x="34" y="33" width="20" height="20" rx="5" fill="#ffc400" transform="rotate(16 44 43)"/></svg>';
const FALL = '<span class="fall"><i>우</i><i>수</i><i>수</i></span>', FONTS = "<!--fonts-->", pages = [];
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; manifest-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'";

function page({ path, title, description, body, og, phone, ai, lost, hero, bare, file = join(path, "index.html"), ld }) {
  const rel = "../".repeat(path.split("/").length - 1), img = [og, "home"].flat().find((n) => n && existsSync(join(ROOT, "og", `${n}.jpg`))), url = `${SITE}/${path}`, here = (p) => (p === path ? ' aria-current="page"' : "");
  // 없는 주소에서 열리는 쪽은 어느 깊이에서든 열리므로 맨 위부터 적는다.
  const base = lost ? `${new URL(SITE).pathname.replace(/\/$/, "")}/` : rel;
  pages.push({ path, file, lost, html: `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
${head({ title, description, url, image: img && `${SITE}/og/${img}.jpg`, lost })}
<meta name="theme-color" content="#1c2b25"><meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="${base}assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${base}assets/pictures/icon-180.png"><link rel="manifest" href="${base}manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${FONTS}
<link rel="stylesheet" href="${base}assets/style.css">
<link rel="stylesheet" href="${base}assets/phone.css" media="(max-width: 60rem)">
<script src="${base}assets/boot.js"></script>
<script type="module" src="${base}assets/app.js"></script>
${ld ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...ld(url) }).replaceAll("<", "\\u003c")}</script>` : ""}
</head>
<body data-rel="${base}"${phone ? ` data-phone="${phone}"` : ""}${ai ? ` data-pick="${ai}"` : ""}>
<a class="skip" href="#main">본문으로 바로 가기</a>
${hero ? '<div class="back" data-back><p class="what"><span>부모님 폰 바꾸기 전날 밤, </span>새 폰으로 안 따라오는 것을 미리 보여 드립니다</p></div>' : ""}${bare ? "" : `<header class="top"><div class="wrap"><a class="brand" href="${base || "./"}" aria-label="${NAME} 첫 화면"${here("")}>${FALL}</a><nav aria-label="주요 메뉴">${[["ai/", "AI별 답"], ["weeks/", "이번 주"], ["phones/", "폰 찾기"]].map(([to, ko]) => `<a href="${base}${to}"${here(to)}>${ko}</a>`).join("")}</nav></div></header>`}
<main id="main">${body(base)}</main>
<footer class="foot"><div class="wrap"><p class="brand">${FALL}</p><p>부모님 폰을 바꿔 드리기 전날 밤, 새 폰으로 안 따라오는 것을 먼저 떨어뜨려 보는 곳입니다.</p><p>추천 횟수 출처: ${out("https://www.genrank.com/ko-kr", "GenRank.com")}, ${V.range(gr.weeks)} 측정. 옮겨지는지는 ${day(guide.checked)}에 읽은 공식 안내를 따랐습니다.</p><p class="links"><a href="${base}ai/">AI별 답</a><a href="${base}questions/">AI에게 물은 질문</a><a href="${base}brands/">브랜드</a><a href="${base}folder-phones/">버튼 폴더폰</a><a href="${base}pour/">두 화면 맞대기</a><a href="${base}phones/">폰 찾기</a><a href="${base}weeks/">이번 주에 바뀐 것</a><a href="${base}about/">세는 법과 한계</a>${REPO ? out(REPO, "소스 코드") : ""}</p></div></footer>
</body>
</html>
` });
}

const SHARE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 12.5V3m0 0L6.5 6.5M10 3l3.5 3.5M4 10.5V16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-5.5"/></svg>';
const hero = (S, rel) => `<section class="hero${S.pick ? " has-asks" : ""}" data-hero><div class="wrap"><div class="say">${S.pick ? P.askedHtml(S, rel) : ""}
<p class="ask"><span class="nb">${V.pick("from", "지금 쓰는 폰", S.from)}에서</span> <span class="nb">${V.pick("to", "새로 살 폰", S.phone)}<span data-ro>${to(S.phone.ko).slice(S.phone.ko.length)}</span> 바꾸면</span></p>
<h1><span class="sr" data-full>${V.askLine(S.from, S.phone)}</span> <span class="big" data-h1>${V.h1(S)}</span></h1>
<p class="lead" data-lead>${V.leadHtml(S)}</p>
<p class="actions"><a class="button" href="#list">챙길 것 보기</a><a class="button is-ghost is-twin" href="${rel}pour/?from=${S.from.id}&to=${S.phone.id}" data-twin>휴대폰으로 받기</a><button class="again" type="button" data-again>다시 쏟기</button><button class="again is-send" type="button" data-send aria-label="그림으로 보내기">${SHARE}<span>그림으로 보내기</span></button></p>
<p class="source" data-source>${V.sourceHtml(S)}</p><p class="kept" data-kept role="status"></p></div>
<div class="stage">${still(640, 600, S)}<p class="tip" data-tip role="status"></p></div></div><a class="floor" href="#list">챙길 것 보기<svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1.5 1.5 4.5 4.5 4.5-4.5"/></svg></a></section>`;
const list = (S) => `<section class="band is-sheet" id="list"><div class="wrap"><div class="head"><h2>옛 폰을 버리기 전에</h2></div><div class="cols"><div data-list>${V.listHtml(S)}</div>
<aside class="when"><div class="mini${S.phone.flip ? " is-flip" : ""}" aria-hidden="true"><p><span>11:47</span><b data-mini>${esc(S.phone.ko)}</b></p><ul data-slots>${V.slotsHtml(S)}</ul></div><h3>새 폰 받는 날</h3><input type="date" aria-label="새 폰 받는 날" max="2099-12-31"><p data-day aria-live="polite">${V.dayHtml(S, "")}</p><p class="stack"><button class="button is-wide" type="button" data-send>가족에게 보내기</button><button class="button is-plain" type="button" data-cal>캘린더에 넣기</button></p><p class="said" data-said role="status"></p></aside></div></div><div class="bar"><p data-bar><b>${V.todo(S.items).length}가지 남음</b></p><button class="button" type="button" data-send>가족에게 보내기</button></div></section>`;
// AI마다 주별로 맨 먼저 말한 폰의 표
const board = (rel, all) => `<section class="band${all ? " is-sheet" : " is-board"}" id="board"><div class="wrap"><h2>${P.boardHead(data)}</h2><p class="lead">${P.boardLead(data)}</p>${P.boardHtml(data, rel, { all })}<p class="source">${P.boardSource(data)}</p>${all ? "" : `<p class="more"><a href="${rel}ai/">지금은 재지 않는 AI까지 보기</a><a href="${rel}weeks/">이번 주에 바뀐 폰</a></p>`}</div></section>`;
// 두 화면 맞대기로 가는 구역
const twin = (S, rel) => `<section class="band is-pair"><div class="wrap"><div><h2>떨어지는 것을<br>휴대폰으로 받아 보세요</h2><p class="lead">이 화면 아래에 휴대폰을 대면 따라오는 것만 그 안에 들어갑니다. 안 들어온 것은 그 폰에 챙길 것으로 남습니다.</p><p class="actions"><a class="button" href="${rel}pour/?from=${S.from.id}&to=${S.phone.id}" data-twin>두 화면으로 해 보기</a></p></div><picture><source media="(max-width: 60rem)" srcset="${rel}assets/pictures/pair-phone.webp" width="700" height="1130"><img src="${rel}assets/pictures/pair.webp" width="1120" height="1230" loading="lazy" alt="옛 폰이 든 화면 아래에 새 휴대폰을 댄 모습. 연락처와 사진과 문자는 새 휴대폰 안에 들어가고, 카톡 대화는 휴대폰 위쪽 끝에 부딪혀 튕겨 나간다."></picture></div></section>`;
const seen = (b) => (b ? ` AI 답 ${b.answers}편 중 ${b.n}편이 권한 폰입니다.` : "");
const SAMPLE = "부모님께는 화면이 큰 갤럭시 A17이나 갤럭시 A37을 추천합니다. 버튼이 편하시면 갤럭시 폴더2도 좋고, 가족이 모두 아이폰을 쓰면 iPhone 17e도 괜찮습니다.";
const paste = `<section class="band is-sheet" id="paste"><div class="wrap cols"><div><h2>AI에게 이미 물어보셨나요?</h2><p class="lead">받은 답을 붙여 넣으면 그 안의 폰마다 무엇이 떨어지는지 알려 드립니다. 글은 이 브라우저 밖으로 나가지 않습니다.</p></div><div class="paste"><textarea data-paste rows="5" aria-label="AI에게 받은 답" placeholder="AI에게 받은 답을 여기에 붙여 넣으세요"></textarea><p class="hint"><span data-hint>예시로 넣어 둔 답입니다.</span> <button class="text" type="button" data-sample="${esc(SAMPLE)}">지우고 받은 답 넣기</button></p><div data-found aria-live="polite"></div></div></div><div class="wrap cols reask"><div><h2>아직이라면 이렇게 물어보세요</h2><p class="lead">지금 쓰는 폰과 옮겨야 할 것을 넣은 질문입니다. 위에서 폰을 고르면 따라 바뀝니다.</p></div><div><p class="quote" data-ask>${esc(V.question(V.FROMS[0]))}</p><button class="button is-plain" type="button" data-askcopy>질문 복사</button><p class="said" data-asked role="status"></p><p class="tried">이 질문을 ${asked.model}에 ${tried("ours").length}번 물어봤습니다. 교통카드, 신분증, 인증서는 ${heard("ours", ...THREE)}번 모두 나왔습니다. <b>카톡 임시 백업이 14일 뒤 지워진다는 말은 ${heard("ours", TERM) ? `${heard("ours", TERM)}번뿐이었습니다` : "한 번도 없었습니다"}.</b> 답을 받은 뒤에도 위의 챙길 것을 함께 보세요.</p><p class="source">${day(asked.date)}에 직접 물은 결과이고 GenRank.com 측정이 아닙니다. <a href="about/#asked">물어본 방법</a></p></div></div></section>`;

{
  const S = { ...V.state(data, "galaxy", data.first, [], data.ai), rel: "" }, b = S.phone.best;
  page({
    ...META.home({ line: sentence(S.from, S.phone, S.items), seen: seen(b) }), hero: true,
    ld: (url) => ({ "@type": "WebApplication", name: NAME, url, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", inLanguage: "ko", offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" }, description: "새 폰으로 바꾸기 전에 카카오톡, 사진, 교통카드처럼 안 따라오는 것을 미리 보여 주는 도구" }),
    body: (rel) => `${hero(S, rel)}${list(S)}${board(rel)}${V.careHtml(data)}${twin(S, rel)}${paste}`,
  });
}
// AI 하나의 쪽. 첫 화면에서 그 AI를 누른 것과 같은 장면으로 열리고, 아래에 주마다 말한 폰이 차례대로 있다.
for (const a of data.picks.ais) { const pick = P.pickOf(data, a.id); if (!pick) continue; const S = V.state(data, "galaxy", pick.phone.id, [], a.id), top = pick.skip ?? pick.phone, asked10 = a.weeks.filter(Boolean).length;
  page({
    ...META.ai({ ai: a, top, date: V.date(pick.week), weeks: asked10 }), hero: true, phone: pick.phone.id, ai: a.id,
    ld: (url) => ({ "@type": "BreadcrumbList", itemListElement: [[NAME, `${SITE}/`], ["AI별 답", `${SITE}/ai/`], [a.ko, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }),
    body: (rel) => `${hero(S, rel)}${list({ ...S, rel })}<section class="band"><div class="wrap"><h2>${esc(subj(a.ko))} 주마다 말한 폰</h2><p class="lead">“${esc(gr.questions[0].text)}”에 답하며 이름을 꺼낸 차례입니다. 노란 것은 수리가 끝났거나 카톡이 안 깔리는 폰입니다. 옛 폰에서 무엇을 챙기라고 한 답은 ${num(a.care.of)}편 중 ${num(a.care.n)}편입니다.</p>${P.storyHtml(data, a, rel)}<p class="source">${P.boardSource(data)}</p><p class="more"><a href="${rel}ai/">AI끼리 견주기</a></p></div></section>`,
  });
}
page({
  ...META.ais({ count: P.live(data).length, weeks: gr.weeks.length, same: gr.picks.same, pairs: gr.picks.pairs }),
  body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>AI마다 권한 효도폰</h1><p class="lead">“${esc(gr.questions[0].text)}”를 AI ${data.picks.ais.length}곳에 ${gr.weeks.length}주 동안 물은 답입니다. AI 이름을 누르면 그 AI가 권한 폰으로 쏟아 볼 수 있습니다.</p><p class="source">출처: ${out(P.answerUrl(gr.picks.slug), "GenRank.com AI별 답변")}, ${V.range(gr.weeks)} 측정<span data-stale></span></p></div></section>${board(rel, true)}<section class="band"><div class="wrap"><h2>다시 물으면 바뀝니다</h2><p class="lead">${gr.weeks.length}주 동안 AI가 말한 폰 가운데 일주일 뒤 답에도 다시 나온 것은 ${num(gr.picks.named)}번 중 ${num(gr.picks.kept)}번입니다. 답 하나만 보고 사면 다음 주에는 다른 폰이었을 수 있습니다. 어느 폰이 나오든 옛 폰에서 챙길 것은 남습니다.</p></div></section>`,
});
for (const p of data.phones.filter((x) => x.page)) {
  const S = V.state(data, "galaxy", p.id), dead = V.noTalk(S.items), b = S.phone.best, docs = [...new Set([p.id === "galaxy-folder2" ? ["folder2", "folder2Now", "talkNews", "mobileidApp"] : p.id === "style-folder2" ? ["style", "styleTalk"] : []].flat())];
  const why = dead ? `<p class="lead">${esc(topic(p.ko))} ${p.since}에 안드로이드 ${p.os} 폰으로 나왔습니다. 카카오톡은 2026년 4월 13일부터 안드로이드 9 이상에서만 쓸 수 있습니다. 예전에 깔아 둔 카카오톡도 새 버전으로 올릴 수 없어 함께 막혔습니다. 모바일신분증 앱도 안드로이드 8 이상이어야 합니다.</p>` : p.id === "style-folder2" ? '<p class="lead">안드로이드 14 폰이라 카카오톡을 깔 수 있습니다. 화면이 작은 폴더폰이라 모바일신분증 앱이 쓰는 NFC가 있는지는 확인하지 못했습니다. 신분증이 필요하면 사기 전에 매장에 물어보세요.</p>' : "";
  page({
    ...META.phone({ phone: p, dead, seen: seen(b), talk: V.FROMS.some((f) => V.follow(f.id, p).some((i) => i.id === "talk" && i.s === "stay")) }), hero: true, phone: p.id,
    ld: (url) => ({ "@type": "BreadcrumbList", itemListElement: [[NAME, `${SITE}/`], ["폰 찾기", `${SITE}/phones/`], ...(V.brandOf(p) ? [[V.brandOf(p).ko, `${SITE}/brands/${V.brandOf(p).id}/`]] : []), [p.ko, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }),
    body: (rel) => `${hero(S, rel)}${list({ ...S, rel })}<section class="band"><div class="wrap"><h2>${dead ? `${esc(p.ko)}에 카톡이 안 깔리는 까닭` : "옛 폰에 따라 달라집니다"}</h2>${why}${dead ? "" : V.tableHtml(p)}${docs.length ? `<p class="source">근거: ${docs.map((d) => out(guide.docs[d].url, `${guide.docs[d].by}, ${guide.docs[d].title}`)).join(", ")}</p>` : ""}<p class="more">${V.brandOf(p) ? `<a href="${rel}brands/${V.brandOf(p).id}/">AI가 권한 다른 ${V.brandOf(p).ko} 폰</a>` : ""}${p.flip ? `<a href="${rel}folder-phones/">버튼 달린 폴더폰 견주기</a>` : ""}</p></div></section><section class="band is-sheet"><div class="wrap cols"><div data-proof>${V.proofHtml(S)}</div><div data-others>${V.others(S, rel)}</div></div></section>`,
  });
}
const names = (q) => Object.entries(q.phones).map(([id, n]) => ({ p: data.phones.find((p) => p.id === id), n }));
for (const q of gr.questions) {
  const rows = names(q), nick = nickOf(q.slug), dead = rows.filter((r) => r.p.talk === "no"), wine = rows.find((r) => r.p.id === "lg-wine");
  page({
    ...META.question({ question: q, nick, rows, ais: botsOf(q) }),
    ld: () => ({ "@type": "ItemList", name: `AI가 권한 ${nick}`, itemListElement: rows.slice(0, 20).map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.p.ko, ...(r.p.page ? { url: `${SITE}/phones/${r.p.id}/` } : {}) })) }),
    body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>AI가 권한 ${nick} ${rows.length}종</h1><p class="lead">“${esc(q.text)}”에 AI ${botsOf(q)}곳이 최근 ${gr.weeks.length}주 동안 한 답 ${num(q.answers)}편에서 셌습니다. ${dead.length ? `이 가운데 ${esc(topic(dead[0].p.ko))} 카톡이 안 깔립니다.` : "이름을 누르면 바꿀 때 떨어지는 것이 보입니다."}${wine ? ` LG 와인폰을 권한 답도 ${wine.n}편 있습니다. LG전자는 2021년에 휴대폰 사업을 끝냈습니다.` : ""}</p><p class="source">출처: ${out(V.askUrl(q.slug), "GenRank.com 질문과 답변")}, ${V.range(gr.weeks)} 측정<span data-stale></span>${wine ? `. ${guide.docs.lg.by}, ${out(guide.docs.lg.url, guide.docs.lg.title)}` : ""}</p></div></section><section class="band is-sheet"><div class="wrap"><h2>갤럭시에서 바꿀 때 떨어지는 것</h2><p class="lead">노란 조각 하나가 챙기지 않으면 새 폰에 없는 것 하나입니다. ${V.baseNote(V.FROMS[0])}</p>${V.groupsHtml(rows, q, V.FROMS[0], rel)}<p class="source">편수는 그 폰 이름이 나온 답의 수입니다. 판매량이나 품질 순위가 아닙니다.</p></div></section><section class="band"><div class="wrap"><h2>다른 질문</h2>${asks(rel, q.slug)}</div></section>`,
  });
}
function asks(rel, but) { return `<ul class="rows">${gr.questions.filter((q) => q.slug !== but).map((q) => `<li><a class="who" href="${rel}questions/${q.slug}/">${esc(q.text)}</a><span class="cnt">답 ${num(q.answers)}편</span><span class="res">폰 ${Object.keys(q.phones).length}종</span></li>`).join("")}</ul>`; }
page({ ...META.questions({ count: gr.questions.length, answers: gr.answers }), body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>AI에게 물은 휴대폰 질문 ${gr.questions.length}개</h1><p class="lead">AI ${new Set(gr.ais.map((a) => aiOf(a).id)).size}곳이 최근 ${gr.weeks.length}주 동안 한 답 ${num(gr.answers)}편에서 폰 이름을 셌습니다.</p><p class="source">출처: ${out("https://www.genrank.com/ko-kr/c/products-electronics-phones", "GenRank.com 휴대폰 분류")}, ${V.range(gr.weeks)} 측정<span data-stale></span></p></div></section><section class="band is-sheet"><div class="wrap">${asks(rel)}</div></section>` });
// 휴대폰 분류 쪽. 종류별로 모으고, 이름으로 찾을 수 있다.
const paged = phones.filter((p) => p.page), KINDS = [["flip", "버튼이 있는 폴더폰", (p) => p.flip], ["galaxy", "갤럭시", (p) => p.kind === "galaxy" && !p.flip], ["iphone", "아이폰", (p) => p.kind === "iphone"], ["android", "그 밖의 안드로이드", (p) => p.kind === "android" && !p.flip]].map(([id, ko, test]) => ({ id, ko, list: paged.filter(test) })), dies = (p) => V.noTalk(V.follow("galaxy", p));
page({
  ...META.phones({ weeks: gr.weeks.length, answers: gr.answers, count: paged.length }),
  ld: () => ({ "@type": "ItemList", name: "AI가 권한 휴대폰", itemListElement: paged.slice(0, 50).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.ko, url: `${SITE}/phones/${p.id}/` })) }),
  body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>AI가 권한 휴대폰 ${paged.length}종</h1><p class="lead">답 ${MIN}편 이상이 권한 폰만 모았습니다. 이름을 누르면 바꿀 때 무엇이 떨어지는지 보입니다.</p><p class="source">출처: ${out(`${V.GR}/c/products-electronics-phones`, "GenRank.com 휴대폰 분류")}, 답 ${num(gr.answers)}편, ${V.range(gr.weeks)} 측정<span data-stale></span></p></div></section><section class="band is-sheet"><div class="wrap"><label class="find is-page"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4.5 4.5"/></svg><span class="sr">폰 이름 찾기</span><input type="search" data-find placeholder="폰 이름 찾기" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label><div data-none hidden><p class="empty"></p><ul class="anys">${V.ANY.map((p) => `<li><a href="${V.hrefOf(rel, p)}">${p.ko}</a></li>`).join("")}</ul></div>${KINDS.map((k) => `<section class="kind" id="${k.id}" data-kind><h2>${k.ko} <small>${k.list.length}종</small></h2><ol class="names">${k.list.map((p) => `<li data-name="${esc(p.ko)}"><a class="who" href="${V.hrefOf(rel, p)}">${esc(p.ko)}</a>${dies(p) ? '<span class="cnt is-dead">카톡 안 깔림</span>' : `<span class="cnt">${p.answers ? `답 ${num(p.answers)}편` : "요즘 답에 없음"}</span>`}</li>`).join("")}</ol></section>`).join("")}<p class="source">편수는 휴대폰 질문 ${gr.questions.length}개의 답 가운데 그 폰이 나온 답의 수입니다. 판매량이나 품질 순위가 아닙니다.</p></div></section>`,
});
// 브랜드 쪽
const brandRows = gr.brands.map((x) => ({ ...x, ...V.BRANDS.find((b) => b.id === x.id) })).sort((a, b) => b.answers - a.answers).map((b) => ({ ...b, list: byKind((p) => p.kind !== "button" && V.brandOf(p)?.id === b.id) })), totals = gr.weeks.map((w) => gr.weekly.find((x) => x.week === w).answers);
for (const b of brandRows) page({
  ...META.brand({ brand: b, weeks: gr.weeks.length, answers: gr.answers }),
  ld: (url) => ({ "@type": "BreadcrumbList", itemListElement: [[NAME, `${SITE}/`], ["브랜드", `${SITE}/brands/`], [b.ko, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }),
  body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>AI가 권한 ${b.ko} 폰 ${b.list.length}종</h1><p class="lead">휴대폰을 추천한 답 ${num(gr.answers)}편 중 ${num(b.answers)}편이 ${b.ko} 폰을 하나 이상 권했습니다.${b.also ? ` ${b.also}한 수입니다.` : ""}</p><p class="source">출처: ${out(`${V.GR}/c/products-electronics-phones`, "GenRank.com 휴대폰 분류")}, ${V.range(gr.weeks)} 측정<span data-stale></span></p></div></section><section class="band is-sheet"><div class="wrap"><h2>${b.ko} 폰을 권한 답, 주마다</h2>${V.trendHtml(gr.weeks, b.week, totals, `${b.ko} 폰을 권한 답의 수`)}<p class="source">막대 높이는 그 주의 답 가운데 차지한 몫입니다. 숫자는 편수이고, 날짜는 측정한 주의 첫날입니다.</p></div></section><section class="band"><div class="wrap"><h2>갤럭시에서 바꿀 때 떨어지는 것</h2><p class="lead">${V.baseNote(V.FROMS[0])}</p>${V.groupsHtml(b.list.map((p) => ({ p, n: p.answers })), null, V.FROMS[0], rel)}</div></section><section class="band is-sheet"><div class="wrap"><h2>다른 브랜드</h2>${brands(rel, b.id)}</div></section>`,
});
function brands(rel, but) { return `<ul class="rows">${brandRows.filter((b) => b.id !== but).map((b) => `<li><a class="who" href="${rel}brands/${b.id}/">${b.ko}</a><span class="cnt">답 ${num(b.answers)}편</span><span class="res">폰 ${b.list.length}종</span></li>`).join("")}</ul>`; }
page({ ...META.brands({ rows: brandRows, weeks: gr.weeks.length, answers: gr.answers }), body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>AI가 권한 휴대폰 브랜드 ${brandRows.length}곳</h1><p class="lead">휴대폰을 추천한 답 ${num(gr.answers)}편에서 그 브랜드의 폰을 하나라도 권한 답을 셌습니다.</p><p class="source">출처: ${out(`${V.GR}/c/products-electronics-phones`, "GenRank.com 휴대폰 분류")}, ${V.range(gr.weeks)} 측정<span data-stale></span></p></div></section><section class="band is-sheet"><div class="wrap">${brands(rel)}</div></section>` });
// 버튼 폴더폰 쪽. 부모님 폰으로 가장 많이 찾지만, 겉모습이 같아도 카톡이 되는 폰과 안 되는 폰이 갈린다.
{
  const flips = data.phones.filter((p) => p.flip || (p.kind === "button" && p.all)), ok = flips.find((p) => p.talk === "yes"), no = flips.find((p) => p.talk === "no"), of = gr.questions[0].answers, cell = (c, t) => `<td class="${c}"><span class="mark">${t}</span></td>`;
  const row = (name, f) => `<tr><th scope="row">${name}</th>${flips.map(f).join("")}</tr>`;
  if (ok && no) page({
    ...META.folder({ ok: ok.ko, no: no.ko, count: flips.length }),
    ld: (url) => ({ "@type": "BreadcrumbList", itemListElement: [[NAME, `${SITE}/`], ["폰 찾기", `${SITE}/phones/`], ["버튼 폴더폰", url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }),
    body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>버튼 폴더폰, 카톡 되는 것과 안 되는 것</h1><p class="lead">${esc(topic(no.ko))} 카톡이 안 깔리고 ${esc(topic(ok.ko))} 깔립니다. ${no.best?.can ? `그런데 ${esc(obj(no.ko))} 권한 AI 답 ${num(no.best.read)}편 중 ${num(no.best.can)}편은 카톡이 된다고 했습니다.` : ""}</p><p class="source">출처: ${out(V.askUrl(gr.questions[0].slug), "GenRank.com 효도폰 질문")}, ${V.range(gr.weeks)} 측정<span data-stale></span></p></div></section><section class="band is-sheet"><div class="wrap"><h2>AI가 권한 폴더폰 ${flips.length}종</h2><div class="proof is-wide"><table><thead><tr><td></td>${flips.map((p) => `<th scope="col">${esc(p.ko)}</th>`).join("")}</tr></thead><tbody>
${row("카카오톡", (p) => (p.talk === "yes" ? cell("is-hit", "깔림") : p.talk === "no" ? cell("is-lost", "안 깔림") : cell("is-none", "확인 못 함")))}
${row("모바일 신분증", (p) => (p.os && p.os < 8 ? cell("is-lost", "못 씀") : cell("is-none", "확인 못 함")))}
${row("안드로이드", (p) => cell("is-none", p.os ? `${p.os}` : "확인 못 함"))}
${row("효도폰으로 권한 답", (p) => cell("is-none", out(V.askUrl(gr.questions[0].slug), `${num(p.q[gr.questions[0].slug] ?? 0)}편 / ${num(of)}편`)))}
${row("카톡 된다고 한 답", (p) => cell("is-none", p.best?.can !== undefined ? out(V.askUrl(p.best.slug), `${num(p.best.can)}편`) : "세지 않음"))}
</tbody></table></div><p class="more">${flips.filter((p) => p.page).map((p) => `<a href="${rel}phones/${p.id}/">${esc(to(p.ko))} 바꾸면 떨어지는 것</a>`).join("")}</p><p class="source">근거: ${["talkNews", "folder2", "folder2Now", "styleTalk", "mobileidApp", "lg"].map((d) => out(guide.docs[d].url, `${guide.docs[d].by}, ${guide.docs[d].title}`)).join(", ")}</p></div></section>`,
  });
}
// 주마다 바뀐 것. 새 주가 측정되면 쪽이 하나 늘고, 지난 주의 쪽은 그 주소 그대로 남는다.
const part = (title, list, rel, none, ago) => `<section><h3>${title} <small>${list.length}종</small></h3>${V.moveHtml(list, rel, none, ago)}</section>`;
function weekBody(i, rel) {
  const w = gr.weekly[i], prev = gr.weekly[i + 1], ago = V.agoOf(w.week, prev?.week), c = V.changes(w, prev, data), can = Object.entries(w.can).map(([id, by]) => ({ p: data.phones.find((p) => p.id === id), by })).filter((x) => x.p);
  return `<section class="band is-sheet"><div class="wrap"><div class="facts">${can.map(({ p, by }) => `<p><b>${num(by.length)}편</b>${esc(p.ko)}에서 카톡이 된다고 한 답. ${by.map(esc).join(", ")}</p>`).join("") || `<p><b>0편</b>카톡이 안 깔리는 폰을 된다고 한 답</p>`}<p><b>${num(w.care)}편</b>옛 폰에서 챙기라고 한 답. 이 주의 답 ${num(w.answers)}편 중</p></div><p class="source">출처: GenRank.com ${out(`${V.GR}/c/products-electronics-phones`, `휴대폰 질문 ${gr.questions.length}개`)}의 답, ${V.date(w.week)} 주 측정. 아래 편수를 누르면 그 폰의 GenRank.com 페이지가 열립니다.</p>${w.unread ? `<p class="source">이 주의 답 가운데 ${num(w.unread)}편은 아직 원문을 읽지 않아 두 숫자에 넣지 않았습니다. 읽고 나면 늘 수 있습니다.</p>` : ""}</div></section>${prev ? `<section class="band"><div class="wrap"><h2>${ago}와 견주면</h2>${prev.ais !== w.ais ? `<p class="lead">${ago}에는 AI ${prev.ais}곳, 이 주에는 ${w.ais}곳을 쟀습니다. 그만큼 편수가 달라 보일 수 있습니다.</p>` : ""}<div class="moves">${part(`${ago}에 없던 폰`, c.fresh, rel, "새로 들어온 폰이 없습니다.", ago)}${part("이 주에 빠진 폰", c.gone, rel, "빠진 폰이 없습니다.", ago)}${part("편수가 는 폰", c.up, rel, "편수가 는 폰이 없습니다.", ago)}${part("편수가 준 폰", c.down, rel, "편수가 준 폰이 없습니다.", ago)}</div><p class="source">출처: ${out(`${V.GR}/c/products-electronics-phones`, `GenRank.com 휴대폰 질문 ${gr.questions.length}개`)}, ${V.date(prev.week)} 주와 ${V.date(w.week)} 주 측정. 편수는 질문 ${gr.questions.length}개의 답을 합쳐 셌습니다.</p></div></section>` : `<section class="band"><div class="wrap"><h2>이 주에 많이 권한 폰</h2><p class="lead">이 주부터 셌습니다. 그 앞 주는 답을 받을 수 없어 견줄 숫자가 없습니다.</p>${V.moveHtml(Object.entries(w.phones).map(([id, n]) => ({ p: data.phones.find((p) => p.id === id), n })).filter((x) => x.p).sort((x, y) => y.n - x.n).slice(0, 12), rel, "")}</div></section>`}`;
}
const weekLead = (i) => { const w = gr.weekly[i], prev = gr.weekly[i + 1], ago = V.agoOf(w.week, prev?.week), c = V.changes(w, prev, data); return `AI ${w.ais}곳이 휴대폰을 추천한 답 ${num(w.answers)}편${prev ? `을 ${ago}와 견줬습니다. ${c.fresh.length || c.gone.length ? `${ago}에 없던 폰이 ${c.fresh.length}종 들어오고, ${c.gone.length}종이 빠졌습니다.` : `답에 나온 폰은 ${ago}와 같습니다.`}` : "입니다."}`; };
const past = (rel, but) => `<ul class="rows is-weeks">${gr.weekly.map((w, i) => ({ w, c: V.changes(w, gr.weekly[i + 1], data), first: !gr.weekly[i + 1] })).filter(({ w }) => w.week !== but).map(({ w, c, first }) => `<li><a class="who" href="${rel}weeks/${w.week}/">${V.date(w.week)} 주</a><span class="cnt">답 ${num(w.answers)}편</span><span class="res">${first ? "세기 시작" : `앞 주에 없던 폰 ${c.fresh.length}종`}</span></li>`).join("")}</ul>`;
gr.weekly.forEach((w, i) => { const newer = gr.weekly[i - 1], older = gr.weekly[i + 1]; page({
  ...META.week({ first: !older, week: w.week, day: day(w.week), date: V.date(w.week), lead: weekLead(i) }),
  body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>${V.date(w.week)} 주에 ${older ? "바뀐 것" : "권한 폰"}</h1><p class="lead">${weekLead(i)}</p><p class="actions">${older ? `<a class="button is-ghost" href="${rel}weeks/${older.week}/">${V.date(older.week)} 주</a>` : ""}${newer ? `<a class="button is-ghost" href="${rel}weeks/${newer.week}/">${V.date(newer.week)} 주</a>` : ""}</p></div></section>${weekBody(i, rel)}`,
}); });
page({
  ...META.weeks({ date: V.date(gr.weeks[0]), lead: weekLead(0) }),
  body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>이번 주 AI 답에서 바뀐 것</h1><p class="lead">${weekLead(0)}</p><p class="source">${V.date(gr.weeks[0])} 주 측정입니다<span data-stale></span>. 월요일 저녁마다 새 답을 받아 다시 셉니다. 다음은 ${V.kday(V.plus(gr.weeks[0], 8))}입니다.</p></div></section>${weekBody(0, rel)}<section class="band is-sheet"><div class="wrap"><h2>지난 주들</h2>${past(rel, gr.weeks[0])}</div></section>`,
});
// 두 화면 맞대기. pour는 위 화면(옛 폰이나 컴퓨터), catch는 그 아래에 대는 휴대폰이 연다.
{
  const S = V.state(data, "galaxy", data.first), cell = (i) => `<li><i data-cell="${i.id}">${glyph(i.id)}<b>${i.short ?? i.label}</b></i></li>`;
  page({
    ...META.pour(),
    body: (rel) => { const url = `${SITE}/catch/?from=${S.from.id}&to=${S.phone.id}`; return `<section class="hero is-above" data-above><div class="wrap"><div class="say"><p class="ask">${V.pick("from", "지금 폰", S.from)}에서 <span class="nb">${V.pick("to", "새 폰", S.phone)}<span data-ro>${to(S.phone.ko).slice(S.phone.ko.length)}</span></span> 바꾸면</p>
<h1>새 폰을 이 화면 아래에 대세요</h1><p class="lead">모두 떨어지지만, 따라오는 것만 새 폰에 들어갑니다. 노란 것은 못 들어가고 챙길 것으로 남습니다.</p>
<div class="scan"><a href="${url}" data-url data-qr>${qrSvg(url, "새 폰 카메라로 찍는 QR 코드")}</a><p><b>새 폰 카메라로 찍으세요</b><span>지금 쓰는 휴대폰으로 해 봐도 됩니다. 앱도 가입도 없고, 두 기기를 연결하지 않습니다.</span><span data-me role="status"></span></p></div><p class="source" data-why>${V.whyHtml(S)}</p><p class="kept" data-kept role="status"></p></div>
<div class="spot" data-spot><p><b data-count></b><span>이 자리에 대세요</span></p></div></div></section>`; },
  });
  page({
    ...META.catch(), bare: true,
    body: (rel) => `<section class="catch" data-below><div class="sky"><p class="brand"><a href="${rel}">${FALL}</a></p><h1>이 휴대폰을 <span class="nb">위 화면 아래에</span> 대세요</h1><p class="lead" data-tell>위에서 떨어지는 것 가운데 새 폰으로 따라오는 것만 들어옵니다.</p><p class="kept" data-kept role="status"></p><div class="cue" data-cue><b data-count></b><p>위와 때가 어긋나면, 위에서 첫 조각이 떨어질 때 아래 단추를 누르세요.</p></div><p class="actions"><a class="button" href="${rel}" data-next hidden>챙길 것 보기</a><button class="button is-ghost" type="button" data-sync>위 화면과 때 맞추기</button><span data-synced role="status"></span></p></div>
<ul class="cells">${V.ITEMS.map(cell).join("")}</ul><p class="mine" data-device role="status"></p></section>`,
  });
}
const F = data.phones.find((p) => p.talk === "no" && p.best?.can);
const Q0 = gr.questions[0], omitted = `<h2>낱말만 세면</h2><p>“${esc(Q0.text)}”의 답 ${num(Q0.answers)}편에서 카톡, 교통카드(티머니, 캐시비), 신분증(면허증), 인증서라는 낱말이 있는지 찾았습니다. 카톡은 ${num(Q0.said.talk)}편, 교통카드는 ${num(Q0.said.transit)}편, 신분증은 ${num(Q0.said.idcard)}편, 인증서는 ${num(Q0.said.bank)}편이었습니다. 삼성페이 같은 결제를 말한 답은 ${num(Q0.said.pay)}편, 은행 앱을 말한 답은 ${num(Q0.said.bankapp)}편 있었습니다. 새 폰에서 결제가 되는지와 옛 폰의 잔액이나 인증서를 옮기는 일은 달라 따로 셌습니다.</p><p>휴대폰 답 ${num(gr.answers)}편이 든 출처는 ${num(gr.cited.n)}건(겹친 것 포함)입니다. 그 가운데 카카오 고객센터, 티머니, 모바일신분증, Apple 지원, Google 지원의 쪽은 ${gr.cited.guides ? `${num(gr.cited.guides)}건` : "한 건도 없었"}${gr.cited.guides ? "이었습니다" : "습니다"}.</p>`;
page({
  ...META.about(),
  body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>세는 법과 한계</h1><p class="lead">직접 폰을 바꿔 본 결과가 아니라, AI 답변을 세고 공식 안내를 읽어 만든 결과입니다.</p></div></section><section class="band is-sheet"><article class="wrap prose">
<h2 id="asked">AI에게 다시 물어본 결과</h2><p>우수수가 권하는 질문이 도움이 되는지 ${day(asked.date)}에 ${asked.model}에 직접 물었습니다. 질문마다 새 대화로 ${tried("ours").length}번씩, 인터넷 검색 없이 물었습니다. “${esc(asked.sets[0].question)}”&#8288;라고만 물으면 교통카드, 신분증, 인증서가 모두 나온 답이 ${heard("plain", ...THREE)}편이었고, 우수수의 질문으로는 ${heard("ours", ...THREE)}편이었습니다. 카톡 임시 백업의 기한 14일은 우수수의 질문에도 ${heard("ours", TERM)}편, 언제까지 해야 하는지를 더 물은 질문에도 ${heard("deadline", TERM)}편이었습니다.</p>${heard("ours", DRIVE) ? `<p>또 우수수의 질문에 한 답 ${tried("ours").length}편 가운데 ${heard("ours", DRIVE)}편은 카톡 백업을 구글 드라이브로 설명했습니다. ${out("https://cs.kakao.com/helps_html/1073209316?locale=ko", "카카오 고객센터")}가 안내하는 방법은 대화 임시 백업과 톡클라우드 두 가지이고, 구글 드라이브는 없습니다. 그래서 질문을 건네는 데서 그치지 않고 챙길 것마다 공식 안내를 붙였습니다.</p>` : ""}<p>AI 한 곳에 적은 횟수를 물은 결과라 다른 AI도 같다고 말할 수 없고, 검색을 켜면 달라질 수 있습니다. GenRank.com의 측정과는 방법이 달라 숫자를 섞지 않았습니다. 받은 답은 모두 저장소의 data/asked.json에 있습니다.</p><h2>추천 횟수</h2><p>GenRank.com은 같은 질문을 AI 여러 곳에 매주 다시 묻고 답을 모읍니다. 그 API에서 휴대폰 질문 ${gr.questions.length}개의 최근 ${gr.weeks.length}주 답 ${num(gr.answers)}편을 받았습니다. AI는 모두 ${gr.ais.length}곳으로 ${gr.ais.map(esc).join(", ")}입니다. 주마다 재는 곳이 조금씩 달라, 이번 주는 ${gr.weekly[0].ais}곳입니다. GenRank가 답마다 붙인 이름표에서 폰 이름을 모아, 그 폰이 나온 답의 수를 셌습니다. “갤럭시 A17 LTE”와 “Galaxy A17”처럼 같은 폰을 다르게 적은 이름은 하나로 합쳤고, “갤럭시 A 시리즈”처럼 모델을 알 수 없는 이름은 뺐습니다.</p>
<p>첫 화면과 폰마다의 근거는 질문 하나의 답에서 셉니다. 효도폰 질문에서 ${MIN}편 이상이 권한 폰이면 그 질문이고, 아니면 그 폰을 가장 많이 권한 질문입니다. 폰 찾기, 브랜드, 이번 주는 질문 ${gr.questions.length}개의 답을 합쳐 셉니다.</p><p>편수는 AI가 그 폰을 얼마나 자주 꺼냈는지일 뿐, 판매량이나 품질 순위가 아닙니다. 숫자는 새 주가 측정되면 바뀝니다. 이 쪽의 편수는 모두 ${V.range(gr.weeks)} 주의 답에서 센 것입니다<span data-stale></span>. 출처: GenRank.com ${gr.questions.map((q) => out(V.askUrl(q.slug), q.text)).join(", ")}</p>
${F ? `<h2>카톡이 된다고 한 답</h2><p>${esc(obj(F.ko))} 권한 답 ${F.best.n}편${F.best.read < F.best.n ? ` 가운데 ${F.best.read}편` : ""}의 원문을 AI(Claude)가 하나씩 읽고, 카톡에 대해 뭐라고 했는지 나눴습니다. ${F.best.can}편이 카카오톡을 쓸 수 있다고 적었습니다. 그 말은 <a href="${rel}phones/galaxy-folder2/">갤럭시 폴더2 쪽</a>에 원문 그대로 옮겼고, 판정은 소스 코드의 data/reviewed.json에 있습니다. 새 주의 답은 읽기 전까지 이 수에 넣지 않습니다.</p><p>카카오는 2026년 4월 13일부터 v11.0.0보다 낮은 카카오톡을 쓸 수 없게 했고, v11.0.0은 안드로이드 9부터 깔립니다. ${esc(topic(F.ko))} 출시 자료와 2025년 이용자 글에 모두 안드로이드 6으로 적혀 있습니다. 삼성전자가 지금 버전을 따로 밝힌 문서는 찾지 못했습니다.</p><p>카카오 고객센터의 설치 안내에는 아직 안드로이드 8.0 이상이라고 적혀 있습니다. 4월에 바뀐 기준은 세계일보 기사로 확인했습니다. 어느 쪽을 따르든 안드로이드 6에서는 쓸 수 없습니다.</p>` : ""}
<h2 id="care">옛 폰에서 챙기라고 한 답</h2><p>답 ${num(gr.answers)}편에서 옮기기, 백업, 스마트 스위치, 교통카드, 신분증, 인증서, 재발급 같은 낱말을 찾고, 하나라도 걸린 답은 AI(Claude)가 원문을 읽어 옛 폰에서 무엇을 챙기라고 했는지 적었습니다. “스마트 스위치가 있어 편하다”처럼 무엇을 챙기라는 말이 없는 답은 세지 않았습니다. 이렇게 센 답은 ${num(gr.care.n)}편입니다.${gr.care.of < gr.answers ? ` 걸렸지만 아직 읽지 않은 답 ${num(gr.answers - gr.care.of)}편은 전체 편수에서도 뺐습니다.` : ""} 낱말을 쓰지 않고 돌려 말한 답이 있다면 놓쳤을 수 있습니다. 챙길 것마다 적힌 “N편이 말함”도 같은 판정에서 셉니다.</p>
${omitted}
<h2>따라오는 것과 떨어지는 것</h2><p>${day(guide.checked)}에 읽은 공식 안내를 기준으로 셋으로 나눴습니다. 옮기는 앱이나 백업으로 옮겨진다고 적힌 것은 “따라옴”, 옛 폰에서 따로 백업하거나 새 폰에서 다시 받아야 하는 것은 “챙겨야 함”, 새 폰에서 아예 쓸 수 없는 것은 “못 씀”입니다. 갤럭시끼리 카톡을 옮기려면 두 폰 모두 안드로이드 12 이상이어야 해서, 옛 갤럭시를 둘로 나눴습니다. 통신사, 요금제, 앱 버전에 따라 다를 수 있으니 옛 폰을 지우기 전에 새 폰에서 꼭 열어 보세요.</p>
<h2>확인하지 못한 것</h2><ul class="dots"><li>새 폰에서 카톡에 로그인한 뒤에도 옛 폰에 대화가 남는지. 카카오는 기기를 바꾸기 전에 백업하라고만 안내합니다. 그래서 로그인하기 전에 백업하라고 적었습니다.</li><li>갤럭시 폴더2에서 은행 앱이 되는지.</li><li>LG 와인폰처럼 오래된 버튼폰에 카카오톡이 깔리는지. 그래서 고르는 목록에서 뺐고, AI가 그런 폰을 먼저 말했으면 그다음 폰으로 쏟습니다.</li><li>스타일폴더2에 NFC가 있는지.</li><li>금융인증서와 삼성월렛 카드를 옮기는 방법. 은행 앱에서 확인해 주세요.</li><li>아이폰에서 애플페이 티머니를 환불받는 화면 순서.</li><li>아이폰끼리 옮길 때 카카오톡 대화가 함께 가는지. Apple 안내에는 앱 자료가 iCloud 백업에 들어간다고만 적혀 있어, 임시 백업도 하라고 적었습니다.</li></ul>
<h2>읽은 자료</h2><ul class="dots">${Object.values(guide.docs).map((d) => `<li>${esc(d.by)}, ${out(d.url, d.title)}</li>`).join("")}</ul>
<h2>개인정보</h2><p>고른 폰, 챙긴 것, 날짜, 부모님이 하시는 말은 지금 쓰는 브라우저에만 저장됩니다. 붙여 넣은 글과 휴대폰 기울기는 화면을 움직이는 데만 쓰고 어디로도 보내지 않습니다. 두 화면 맞대기는 이 휴대폰의 안드로이드 버전과 모델 이름을 브라우저에 물어 카톡이 깔리는지 알려 주는데, 버전과 모델 이름은 저장하지 않습니다. 다만 그것으로 대신 고른 폰 종류(‘오래된 갤럭시’처럼)는 QR 코드의 주소에 들어갑니다. 때를 맞춘 값은 창을 닫으면 지워집니다. 맞댄 두 기기는 서로 연결되지 않습니다. 각자의 시계를 보고 같은 때에 같은 장면을 그립니다. 모든 쪽에 바깥으로 보내는 요청을 막는 설정을 넣었고, 글꼴만 Google Fonts에서 받습니다. 방문 기록을 모으지 않습니다.</p></article></section>`,
});
page({ ...META.lost(), body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>이 자리에는 아무것도 없습니다</h1><p class="lead">주소가 바뀌었거나, 자주 권하는 폰 목록에서 빠졌습니다. 폰 이름으로 다시 찾아보세요.</p><p class="actions"><a class="button" href="${rel}phones/">폰 찾기</a><a class="button is-ghost" href="${rel}">첫 화면으로</a></p></div></section>` });

await rm(DIST, { recursive: true, force: true }); await mkdir(join(DIST, "assets"), { recursive: true });
await cp(join(ROOT, "src"), join(DIST, "assets"), { recursive: true });
await writeFile(join(DIST, "assets/data.js"), `export default ${JSON.stringify(data)};\n`);
// 한글 글꼴을 통째로 부르면 수십 조각이 온다. 사이트 전체에서 쓰는 글자를 모아 파일 하나로 받는다.
const code = await Promise.all((await readdir(join(ROOT, "src"))).filter((f) => f.endsWith(".js")).map((f) => readFile(join(ROOT, "src", f), "utf8")));
const letters = encodeURIComponent([...new Set([...pages.map((p) => p.html), ...code, JSON.stringify(data)].join(""))].filter((c) => c >= " " && c < "\u{1f000}" && c !== "\u007f").sort().join(""));
const fonts = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Asta+Sans:wght@400..800&amp;text=${letters}&amp;display=swap">`;
for (const p of pages) { const f = join(DIST, p.file); await mkdir(dirname(f), { recursive: true }); await writeFile(f, p.html.replace(FONTS, () => fonts)); }
await writeFile(join(DIST, "assets/icon.svg"), MARK.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', ""));
if (existsSync(join(ROOT, "og"))) await cp(join(ROOT, "og"), join(DIST, "og"), { recursive: true });
await writeFile(join(DIST, "manifest.webmanifest"), JSON.stringify({ name: `${NAME}: 폰 바꾸기 전날 밤`, short_name: NAME, lang: "ko", start_url: "./", scope: "./", display: "standalone", background_color: "#1c2b25", theme_color: "#1c2b25", icons: [192, 512].map((n) => ({ src: `assets/pictures/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose: "any maskable" })) }));
await writeFile(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
await writeFile(join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.lost).map((p) => `<url><loc>${SITE}/${p.path}</loc><lastmod>${guide.checked > gr.weeks[0] ? guide.checked : gr.weeks[0]}</lastmod></url>`).join("\n")}\n</urlset>\n`);
await writeFile(join(DIST, ".nojekyll"), "");
console.log(`${pages.length}쪽을 만들었습니다. 기준 주소 ${SITE}`);
