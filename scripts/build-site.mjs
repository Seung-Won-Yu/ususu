// data/*.json 으로 dist/ 에 정적 사이트를 만든다. SITE_URL, REPO_URL 환경 변수로 기준 주소를 바꾼다.
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as V from "../src/view.js";
import { sentence, topic, to, obj, subj, num, esc } from "../src/rules.js";
import { still } from "../src/scene.js";
const ROOT = fileURLToPath(new URL("..", import.meta.url)), DIST = join(ROOT, "dist"), json = async (f) => JSON.parse(await readFile(join(ROOT, "data", f), "utf8"));
const SITE = (process.env.SITE_URL ?? "http://localhost:4173").replace(/\/$/, ""), REPO = process.env.REPO_URL ?? "", NAME = "우수수", MIN = 3;
const gr = await json("genrank.json"), guide = await json("guide.json"), asked = await json("asked.json");
// 우수수가 권하는 질문을 AI에게 직접 물어본 기록. 낱말이 나온 답을 센다.
const tried = (id) => asked.sets.find((x) => x.id === id).answers, heard = (id, ...res) => tried(id).filter((t) => res.every((re) => re.test(t))).length, THREE = [/교통카드|티머니/, /신분증/, /인증서/], TERM = /14일|2주/, DRIVE = /(구글|Google) ?드라이브/;
const NICK = { "electronics-phones-best-general-4": "효도폰", "electronics-phones-best-general-2": "가성비 폰", "electronics-phones-best-general-3": "카메라 좋은 폰", "electronics-phones-best-general-5": "폴더블폰", "smartphones-available-today-ko": "가장 좋은 스마트폰" };
// 처음 보여 줄 폰: 효도폰으로 권했는데 카톡이 깔리지 않는 폰. 그런 폰이 없는 주에는 효도폰으로 가장 많이 권한 폰을 쓴다.
const usable = gr.phones.filter((p) => p.kind !== "button"), lead = gr.questions[0], first = usable.find((p) => p.talk === "no" && p.q[lead.slug]) ?? byId(Object.keys(lead.phones)) ?? usable[0];
function byId(ids) { return ids.map((id) => usable.find((p) => p.id === id)).find(Boolean); }
const data = { first: first.id, weeks: gr.weeks, ais: gr.ais, answers: gr.answers, moved: gr.moved, questions: gr.questions, docs: guide.docs, phones: gr.phones.map(({ week, answers, doc, keep, ...p }) => ({ ...p, ...(p.kind !== "button" && (answers >= MIN || p.talk || keep) ? { page: 1 } : {}) })) };
const day = (d) => { const [y, m, n] = d.split("-").map(Number); return `${y}년 ${m}월 ${n}일`; }, out = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}<span class="sr"> (새 창)</span></a>`;
const MARK = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#0f4636"/><rect x="11" y="9" width="20" height="20" rx="5" fill="#fff"/><rect x="34" y="33" width="20" height="20" rx="5" fill="#ffc400" transform="rotate(16 44 43)"/></svg>';
const FALL = '<span class="fall"><i>우</i><i>수</i><i>수</i></span>', FONTS = "<!--fonts-->", pages = [];
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'none'";

function page({ path, title, description, body, og, phone, lost, file = join(path, "index.html"), ld }) {
  const rel = "../".repeat(path.split("/").length - 1), img = [og, "home"].flat().find((n) => n && existsSync(join(ROOT, "og", `${n}.jpg`))), url = `${SITE}/${path}`, here = (p) => (p === path ? ' aria-current="page"' : "");
  // 없는 주소에서 열리는 쪽은 어느 깊이에서든 열리므로 맨 위부터 적는다.
  const base = lost ? `${new URL(SITE).pathname.replace(/\/$/, "")}/` : rel;
  pages.push({ path, file, lost, html: `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${lost ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${NAME}"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}">
${img ? `<meta property="og:image" content="${SITE}/og/${img}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image">` : ""}
<meta name="theme-color" content="#e2eae2"><meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="${base}assets/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${FONTS}
<link rel="stylesheet" href="${base}assets/style.css">
<script src="${base}assets/boot.js"></script>
<script type="module" src="${base}assets/app.js"></script>
${ld ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...ld(url) }).replaceAll("<", "\\u003c")}</script>` : ""}
</head>
<body data-rel="${base}"${phone ? ` data-phone="${phone}"` : ""}>
<a class="skip" href="#main">본문으로 바로 가기</a>
<header class="top"><div class="wrap"><a class="brand" href="${base || "./"}" aria-label="${NAME} 첫 화면"${here("")}>${FALL}</a><nav aria-label="주요 메뉴"><a href="${base}questions/${gr.questions[0].slug}/"${here(`questions/${gr.questions[0].slug}/`)}>AI가 권한 ${NICK[lead.slug]}</a><a href="${base}about/"${here("about/")}>세는 법</a></nav></div></header>
<main id="main">${body(base)}</main>
<footer class="foot"><div class="wrap"><p class="brand">${FALL}</p><p>부모님 폰을 바꿔 드리기 전날 밤, 새 폰으로 안 따라오는 것을 먼저 떨어뜨려 보는 곳입니다.</p><p>추천 횟수 출처: ${out("https://www.genrank.com/ko-kr", "GenRank.com")}, ${V.range(gr.weeks)} 측정. 옮겨지는지는 ${day(guide.checked)}에 읽은 공식 안내를 따랐습니다.</p><p class="links"><a href="${base}questions/">휴대폰 질문 ${gr.questions.length}개</a><a href="${base}about/">세는 법과 한계</a>${REPO ? out(REPO, "소스 코드") : ""}</p></div></footer>
</body>
</html>
` });
}

const hero = (S, rel) => `<section class="hero" data-hero><div class="wrap"><div class="say">
<p class="ask">부모님 폰을 <span class="nb">${V.pick("from", "지금 쓰는 폰", [{ list: V.FROMS }], S.from.id)}에서</span> <span class="nb">${V.pick("to", "새로 살 폰", V.phoneGroups(data, S.phone.id), S.phone.id)}<span data-ro>${to(S.phone.ko).slice(S.phone.ko.length)}</span> 바꾸면</span></p>
<h1><span class="sr" data-full>${V.askLine(S.from, S.phone)}</span> <span class="big" data-h1>${V.h1(S)}</span></h1>
<p class="lead" data-lead>${V.leadHtml(S)}</p>
<p class="actions"><a class="button" href="#list">옛 폰 버리기 전에 챙기기</a><button class="again" type="button" data-again>다시 쏟기</button></p>
<p class="source" data-source>${V.sourceHtml(S)}</p><p class="kept" data-kept role="status"></p></div>
<div class="stage">${still(640, 600, S)}<p class="tip" data-tip role="status"></p></div></div><a class="floor" href="#list">옛 폰 버리기 전에 챙기기<svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1.5 1.5 4.5 4.5 4.5-4.5"/></svg></a></section>`;
const list = (S) => `<section class="band is-sheet" id="list"><div class="wrap"><div class="head"><h2>옛 폰을 버리기 전에</h2></div><div class="cols"><div data-list>${V.listHtml(S)}</div>
<aside class="when"><div class="mini${S.phone.flip ? " is-flip" : ""}" aria-hidden="true"><p><span>11:47</span><b data-mini>${esc(S.phone.ko)}</b></p><ul data-slots>${V.slotsHtml(S)}</ul></div><h3>새 폰 받는 날</h3><input type="date" aria-label="새 폰 받는 날"><p data-day aria-live="polite">${V.dayHtml(S, "")}</p><p class="stack"><button class="button" type="button" data-send>가족에게 보내기</button><button class="button is-plain" type="button" data-cal>캘린더에 넣기</button></p><p class="said" data-said role="status"></p><textarea data-memo hidden readonly rows="8" aria-label="가족에게 보낼 글"></textarea></aside></div></div></section>`;
const seen = (b) => (b ? ` AI 답 ${b.answers}편 중 ${b.n}편이 권한 폰입니다.` : "");
const SAMPLE = "부모님께는 화면이 큰 갤럭시 A17이나 갤럭시 A37을 추천합니다. 버튼이 편하시면 갤럭시 폴더2도 좋고, 가족이 모두 아이폰을 쓰면 iPhone 17e도 괜찮습니다.";
const paste = `<section class="band is-sheet" id="paste"><div class="wrap cols"><div><h2>AI에게 이미 물어보셨나요?</h2><p class="lead">받은 답을 붙여 넣으면 그 안의 폰마다 무엇이 떨어지는지 알려 드립니다. 글은 이 브라우저 밖으로 나가지 않습니다.</p></div><div class="paste"><textarea data-paste rows="5" aria-label="AI에게 받은 답" placeholder="AI에게 받은 답을 여기에 붙여 넣으세요"></textarea><p class="hint"><span data-hint>예시로 넣어 둔 답입니다.</span> <button class="text" type="button" data-sample="${esc(SAMPLE)}">지우고 받은 답 넣기</button></p><div data-found aria-live="polite"></div></div></div><div class="wrap cols reask"><div><h2>아직이라면 이렇게 물어보세요</h2><p class="lead">지금 쓰는 폰과 옮겨야 할 것을 넣은 질문입니다. 위에서 폰을 고르면 따라 바뀝니다.</p></div><div><p class="quote" data-ask>${esc(V.question(V.FROMS[0]))}</p><button class="button is-plain" type="button" data-askcopy>질문 복사</button><p class="said" data-asked role="status"></p><p class="tried">이 질문을 ${asked.model}에 ${tried("ours").length}번 물어봤습니다. 교통카드, 신분증, 인증서는 ${heard("ours", ...THREE)}번 모두 나왔습니다. <b>카톡 임시 백업이 14일 뒤 지워진다는 말은 ${heard("ours", TERM) ? `${heard("ours", TERM)}번뿐이었습니다` : "한 번도 없었습니다"}.</b> 답을 받은 뒤에도 위의 챙길 것을 함께 보세요.</p><p class="source">${day(asked.date)}에 직접 물은 결과이고 GenRank.com 측정이 아닙니다. <a href="about/#asked">물어본 방법</a></p></div></div></section>`;

{
  const S = { ...V.state(data, "galaxy", first.id), rel: "" }, b = S.phone.best;
  page({
    path: "", og: "home", title: `${NAME}: 폰 바꾸기 전날 밤, 안 따라오는 것 미리 보기`,
    description: `부모님 폰을 바꿔 드리기 전에 새 폰으로 안 따라오는 것을 먼저 떨어뜨려 봅니다. ${sentence(S.from, S.phone, S.items)}.${seen(b)}`,
    ld: (url) => ({ "@type": "WebApplication", name: NAME, url, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", inLanguage: "ko", offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" }, description: "새 폰으로 바꾸기 전에 카카오톡, 사진, 교통카드처럼 안 따라오는 것을 미리 보여 주는 도구" }),
    body: (rel) => `${hero(S, rel)}${V.omitHtml(data)}${list(S)}<section class="band" id="proof"><div class="wrap cols"><div data-proof>${V.proofHtml(S)}</div><div data-others>${V.others(S, rel)}</div></div></section>${paste}`,
  });
}
for (const p of data.phones.filter((x) => x.page)) {
  const S = V.state(data, "galaxy", p.id), dead = V.noTalk(S.items), b = S.phone.best, docs = [...new Set([p.id === "galaxy-folder2" ? ["folder2", "folder2Now", "talkNews", "mobileidApp"] : p.id === "style-folder2" ? ["style", "styleTalk"] : []].flat())];
  const why = dead ? `<p class="lead">${esc(topic(p.ko))} ${p.since}에 안드로이드 ${p.os} 폰으로 나왔습니다. 카카오톡은 2026년 4월 13일부터 안드로이드 9 이상에서만 쓸 수 있습니다. 예전에 깔아 둔 카카오톡도 새 버전으로 올릴 수 없어 함께 막혔습니다. 모바일신분증 앱도 안드로이드 8 이상이어야 합니다.</p>` : p.id === "style-folder2" ? '<p class="lead">안드로이드 14 폰이라 카카오톡을 깔 수 있습니다. 화면이 작은 폴더폰이라 모바일신분증 앱이 쓰는 NFC가 있는지는 확인하지 못했습니다. 신분증이 필요하면 사기 전에 매장에 물어보세요.</p>' : "";
  page({
    path: `phones/${p.id}/`, phone: p.id, og: [`phone-${p.id}`, `kind-${p.kind}`],
    title: dead ? `${p.ko} 카카오톡 되나요? 안 깔립니다 | ${NAME}` : `${to(p.ko)} 바꾸면 안 따라오는 것 | ${NAME}`,
    description: dead ? `${topic(p.ko)} 안드로이드 ${p.os} 폰이라 카카오톡을 깔 수 없습니다.${seen(b)} 바꾸기 전에 챙길 것을 확인하세요.` : `갤럭시, 다른 안드로이드, 아이폰에서 ${to(p.ko)} 바꿀 때 카톡 대화, 사진, 교통카드, 인증서가 따라오는지 표로 정리했습니다.${seen(b)}`,
    ld: (url) => ({ "@type": "BreadcrumbList", itemListElement: [[NAME, `${SITE}/`], [NICK[S.ask.slug], `${SITE}/questions/${S.ask.slug}/`], [p.ko, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) }),
    body: (rel) => `${hero(S, rel)}${list({ ...S, rel })}<section class="band"><div class="wrap"><h2>${dead ? `${esc(p.ko)}에 카톡이 안 깔리는 까닭` : "옛 폰에 따라 달라집니다"}</h2>${why}${dead ? "" : V.tableHtml(p)}${docs.length ? `<p class="source">근거: ${docs.map((d) => out(guide.docs[d].url, `${guide.docs[d].by}, ${guide.docs[d].title}`)).join(", ")}</p>` : ""}</div></section><section class="band is-sheet"><div class="wrap cols"><div data-proof>${V.proofHtml(S)}</div><div data-others>${V.others(S, rel)}</div></div></section>`,
  });
}
const names = (q) => Object.entries(q.phones).map(([id, n]) => ({ p: data.phones.find((p) => p.id === id), n }));
for (const q of gr.questions) {
  const rows = names(q), nick = NICK[q.slug] ?? "휴대폰", dead = rows.filter((r) => r.p.talk === "no"), wine = rows.find((r) => r.p.id === "lg-wine");
  page({
    path: `questions/${q.slug}/`, og: [`q-${q.slug}`], title: `AI가 권한 ${nick} ${rows.length}종, 바꾸면 떨어지는 것 | ${NAME}`,
    description: `“${q.text}”에 AI ${gr.ais.length}곳이 한 답 ${q.answers}편에서 폰 ${rows.length}종을 찾았습니다. ${rows.slice(0, 3).map((r) => `${r.p.ko} ${r.n}편`).join(", ")}. 폰마다 새로 바꿀 때 안 따라오는 것을 확인하세요.`,
    ld: () => ({ "@type": "ItemList", name: `AI가 권한 ${nick}`, itemListElement: rows.slice(0, 20).map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.p.ko, ...(r.p.page ? { url: `${SITE}/phones/${r.p.id}/` } : {}) })) }),
    body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>AI가 권한 ${nick} ${rows.length}종</h1><p class="lead">“${esc(q.text)}”에 AI ${gr.ais.length}곳이 최근 ${gr.weeks.length}주 동안 한 답 ${num(q.answers)}편에서 셌습니다. ${dead.length ? `이 가운데 ${esc(topic(dead[0].p.ko))} 카톡이 깔리지 않습니다.` : "이름을 누르면 바꿀 때 떨어지는 것이 보입니다."}${wine ? ` LG 와인폰을 권한 답도 ${wine.n}편 있습니다. LG전자는 2021년에 휴대폰 사업을 끝냈습니다.` : ""}</p><p class="source">출처: ${out(V.askUrl(q.slug), "GenRank.com 질문과 답변")}, ${V.range(gr.weeks)} 측정<span data-stale></span>${wine ? `. ${guide.docs.lg.by}, ${out(guide.docs.lg.url, guide.docs.lg.title)}` : ""}</p></div></section><section class="band is-sheet"><div class="wrap"><h2>갤럭시에서 바꿀 때 떨어지는 것</h2><p class="lead">노란 조각 하나가 챙기지 않으면 새 폰에 없는 것 하나입니다. ${V.baseNote(V.FROMS[0])}</p>${V.groupsHtml(rows, q, V.FROMS[0], rel)}<p class="source">편수는 그 폰 이름이 나온 답의 수입니다. 판매량이나 품질 순위가 아닙니다.</p></div></section><section class="band"><div class="wrap"><h2>다른 질문</h2>${asks(rel, q.slug)}</div></section>`,
  });
}
function asks(rel, but) { return `<ul class="rows">${gr.questions.filter((q) => q.slug !== but).map((q) => `<li><a class="who" href="${rel}questions/${q.slug}/">${esc(q.text)}</a><span class="cnt">답 ${num(q.answers)}편</span><span class="res">폰 ${Object.keys(q.phones).length}종</span></li>`).join("")}</ul>`; }
page({ path: "questions/", og: "home", title: `AI에게 물은 휴대폰 질문 ${gr.questions.length}개 | ${NAME}`, description: `휴대폰을 추천해 달라는 질문 ${gr.questions.length}개에 AI가 한 답 ${gr.answers}편에서 폰 이름을 세고, 폰마다 바꿀 때 안 따라오는 것을 붙였습니다.`, body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>AI에게 물은 휴대폰 질문 ${gr.questions.length}개</h1><p class="lead">AI ${gr.ais.length}곳이 최근 ${gr.weeks.length}주 동안 한 답 ${num(gr.answers)}편에서 폰 이름을 셌습니다.</p><p class="source">출처: ${out("https://www.genrank.com/ko-kr/c/products-electronics-phones", "GenRank.com 휴대폰 분류")}, ${V.range(gr.weeks)} 측정<span data-stale></span></p></div></section><section class="band is-sheet"><div class="wrap">${asks(rel)}</div></section>` });
const F = data.phones.find((p) => p.talk === "no" && p.best?.can);
const Q0 = gr.questions[0], omitted = `<h2>AI가 말하지 않은 것</h2><p>GenRank.com은 AI가 무엇을 말했는지 모읍니다. ${topic(NAME)} 같은 답에서 말하지 않은 것을 셉니다. “${esc(Q0.text)}”의 답 ${num(Q0.answers)}편에서 카톡, 교통카드(티머니, 캐시비), 신분증(면허증), 인증서라는 낱말이 있는지 찾았습니다. 삼성페이 같은 결제를 말한 답은 ${num(Q0.said.pay)}편, 은행 앱을 말한 답은 ${num(Q0.said.bankapp)}편 있었지만, 교통카드나 인증서를 말한 것과 달라 따로 셌습니다.</p><p>휴대폰 답 ${num(gr.answers)}편이 든 출처는 ${num(gr.cited.n)}건(겹친 것 포함)입니다. 그 가운데 카카오 고객센터, 티머니, 모바일신분증, Apple 지원, Google 지원의 쪽은 ${gr.cited.guides ? `${num(gr.cited.guides)}건` : "한 건도 없었"}${gr.cited.guides ? "이었습니다" : "습니다"}.</p>`;
page({
  path: "about/", og: "home", title: `세는 법과 한계 | ${NAME}`, description: `${subj(NAME)} AI 답변을 세는 법, 따라오는 것과 떨어지는 것을 나눈 근거, 확인하지 못한 것을 적었습니다.`,
  body: () => `<section class="hero is-word"><div class="wrap"><h1>세는 법과 한계</h1><p class="lead">직접 폰을 바꿔 본 결과가 아니라, AI 답변을 세고 공식 안내를 읽어 만든 결과입니다.</p></div></section><section class="band is-sheet"><article class="wrap prose">
<h2 id="asked">AI에게 다시 물어본 결과</h2><p>우수수가 권하는 질문이 도움이 되는지 ${day(asked.date)}에 ${asked.model}에 직접 물었습니다. 질문마다 새 대화로 ${tried("ours").length}번씩, 인터넷 검색 없이 물었습니다. “${esc(asked.sets[0].question)}”&#8288;라고만 물으면 교통카드, 신분증, 인증서가 모두 나온 답이 ${heard("plain", ...THREE)}편이었고, 우수수의 질문으로는 ${heard("ours", ...THREE)}편이었습니다. 카톡 임시 백업의 기한 14일은 우수수의 질문에도 ${heard("ours", TERM)}편, 언제까지 해야 하는지를 더 물은 질문에도 ${heard("deadline", TERM)}편이었습니다.</p>${heard("ours", DRIVE) ? `<p>또 우수수의 질문에 한 답 ${tried("ours").length}편 가운데 ${heard("ours", DRIVE)}편은 카톡 백업을 구글 드라이브로 설명했습니다. ${out("https://cs.kakao.com/helps_html/1073209316?locale=ko", "카카오 고객센터")}가 안내하는 방법은 대화 임시 백업과 톡클라우드 두 가지이고, 구글 드라이브는 없습니다. 그래서 질문을 건네는 데서 그치지 않고 챙길 것마다 공식 안내를 붙였습니다.</p>` : ""}<p>AI 한 곳에 적은 횟수를 물은 결과라 다른 AI도 같다고 말할 수 없고, 검색을 켜면 달라질 수 있습니다. GenRank.com의 측정과는 방법이 달라 숫자를 섞지 않았습니다. 받은 답은 모두 저장소의 data/asked.json에 있습니다.</p><h2>추천 횟수</h2><p>GenRank.com은 같은 질문을 AI 여러 곳에 매주 다시 묻고 답을 모읍니다. 그 API에서 휴대폰 질문 ${gr.questions.length}개의 최근 ${gr.weeks.length}주 답 ${num(gr.answers)}편을 받았습니다. AI는 ${gr.ais.map(esc).join(", ")}입니다. GenRank가 답마다 붙인 이름표에서 폰 이름을 모아, 그 폰이 나온 답의 수를 셌습니다. “갤럭시 A17 LTE”와 “Galaxy A17”처럼 같은 폰을 다르게 적은 이름은 하나로 합쳤고, “갤럭시 A 시리즈”처럼 모델을 알 수 없는 이름은 뺐습니다.</p>
<p>편수는 AI가 그 폰을 얼마나 자주 꺼냈는지일 뿐, 판매량이나 품질 순위가 아닙니다. 숫자는 새 주가 측정되면 바뀝니다. 이 쪽의 편수는 모두 ${V.range(gr.weeks)} 주의 답에서 센 것입니다<span data-stale></span>. 출처: GenRank.com ${gr.questions.map((q) => out(V.askUrl(q.slug), q.text)).join(", ")}</p>
${F ? `<h2>카톡이 된다고 한 답</h2><p>${esc(obj(F.ko))} 권한 답 ${F.best.n}편${F.best.read < F.best.n ? ` 가운데 ${F.best.read}편` : ""}의 원문을 AI(Claude)가 하나씩 읽고, 카톡에 대해 뭐라고 했는지 나눴습니다. ${F.best.can}편이 카카오톡을 쓸 수 있다고 적었습니다. 판정은 소스 코드의 data/reviewed.json에 있습니다. 새 주의 답은 읽기 전까지 이 수에 넣지 않습니다.</p><p>카카오는 2026년 4월 13일부터 v11.0.0보다 낮은 카카오톡을 쓸 수 없게 했고, v11.0.0은 안드로이드 9부터 깔립니다. ${esc(topic(F.ko))} 출시 자료와 2025년 이용자 글에 모두 안드로이드 6으로 적혀 있습니다. 삼성전자가 지금 버전을 따로 밝힌 문서는 찾지 못했습니다.</p><p>카카오 고객센터의 설치 안내에는 아직 안드로이드 8.0 이상이라고 적혀 있습니다. 4월에 바뀐 기준은 세계일보 기사로 확인했습니다. 어느 쪽을 따르든 안드로이드 6에서는 쓸 수 없습니다.</p>` : ""}
${gr.moved.n === 0 ? `<h2>옮기는 법을 말한 답</h2><p>답 ${num(gr.moved.of)}편에서 옮기기, 백업, 스마트 스위치, 인증서, 재발급 같은 낱말을 찾았고, 하나도 걸리지 않았습니다. 낱말을 쓰지 않고 돌려 말한 답이 있다면 놓쳤을 수 있습니다.</p>` : ""}
${omitted}
<h2>따라오는 것과 떨어지는 것</h2><p>${day(guide.checked)}에 읽은 공식 안내를 기준으로 셋으로 나눴습니다. 옮기는 앱이나 백업으로 옮겨진다고 적힌 것은 “따라옴”, 옛 폰에서 따로 백업하거나 새 폰에서 다시 받아야 하는 것은 “챙겨야 함”, 새 폰에서 아예 쓸 수 없는 것은 “못 씀”입니다. 갤럭시끼리 카톡을 옮기려면 두 폰 모두 안드로이드 12 이상이어야 해서, 옛 갤럭시를 둘로 나눴습니다. 통신사, 요금제, 앱 버전에 따라 다를 수 있으니 옛 폰을 지우기 전에 새 폰에서 꼭 열어 보세요.</p>
<h2>확인하지 못한 것</h2><ul class="dots"><li>새 폰에서 카톡에 로그인한 뒤에도 옛 폰에 대화가 남는지. 카카오는 기기를 바꾸기 전에 백업하라고만 안내합니다. 그래서 로그인하기 전에 백업하라고 적었습니다.</li><li>갤럭시 폴더2에서 은행 앱이 되는지.</li><li>LG 와인폰처럼 오래된 버튼폰에 카카오톡이 깔리는지. 그래서 고르는 목록에서 뺐습니다.</li><li>스타일폴더2에 NFC가 있는지.</li><li>금융인증서와 삼성월렛 카드를 옮기는 방법. 은행 앱에서 확인해 주세요.</li><li>아이폰에서 애플페이 티머니를 환불받는 화면 순서.</li><li>아이폰끼리 옮길 때 카카오톡 대화가 함께 가는지. Apple 안내에는 앱 자료가 iCloud 백업에 들어간다고만 적혀 있어, 임시 백업도 하라고 적었습니다.</li></ul>
<h2>읽은 자료</h2><ul class="dots">${Object.values(guide.docs).map((d) => `<li>${esc(d.by)}, ${out(d.url, d.title)}</li>`).join("")}</ul>
<h2>개인정보</h2><p>고른 폰, 챙긴 것, 날짜는 지금 쓰는 브라우저에만 저장됩니다. 붙여 넣은 글과 휴대폰 기울기는 화면을 움직이는 데만 쓰고 어디로도 보내지 않습니다. 모든 쪽에 바깥으로 보내는 요청을 막는 설정을 넣었고, 글꼴만 Google Fonts에서 받습니다. 방문 기록을 모으지 않습니다.</p></article></section>`,
});
page({ path: "404.html", file: "404.html", lost: true, title: `찾는 쪽이 없습니다 | ${NAME}`, description: "주소가 바뀌었거나 잘못 적혔습니다.", body: (rel) => `<section class="hero is-word"><div class="wrap"><h1>이 자리에는 아무것도 없습니다</h1><p class="lead">주소가 바뀌었거나, 자주 권하는 폰 목록에서 빠졌습니다. 첫 화면에서 폰을 다시 골라 주세요.</p><p class="actions"><a class="button" href="${rel}">첫 화면으로</a></p></div></section>` });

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
await writeFile(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
await writeFile(join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.lost).map((p) => `<url><loc>${SITE}/${p.path}</loc><lastmod>${guide.checked > gr.weeks[0] ? guide.checked : gr.weeks[0]}</lastmod></url>`).join("\n")}\n</urlset>\n`);
await writeFile(join(DIST, ".nojekyll"), "");
console.log(`${pages.length}쪽을 만들었습니다. 기준 주소 ${SITE}`);
