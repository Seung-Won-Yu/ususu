// 쪽마다 검색 결과와 공유 창에 보이는 제목, 설명, 그림을 정한다. 그림은 og/<이름>.jpg 이고, 여럿을 적으면 앞에서부터 있는 것을 쓴다.
import { esc, num, subj, to, topic } from "../src/rules.js";
export const NAME = "우수수";
const top = (list) => list.slice(0, 3).map(([ko, n]) => `${ko} ${n}편`).join(", ");

export const META = {
  home: ({ line, seen }) => ({
    path: "", og: "home", title: `${NAME}: 폰 바꾸기 전날 밤, 안 따라오는 것 미리 보기`,
    description: `부모님 폰을 바꿔 드리기 전에 새 폰으로 안 따라오는 것을 먼저 떨어뜨려 봅니다. ${line}.${seen}`,
  }),
  ai: ({ ai, top, date, weeks }) => ({
    path: `ai/${ai.id}/`, og: [`ai-${ai.id}`, "ai"], title: `${subj(ai.ko)} 권한 효도폰: ${date} 주는 ${top.ko} | ${NAME}`,
    description: `“부모님 쓰시기 좋은 효도폰 추천해 줘”에 ${subj(ai.ko)} ${weeks}주 동안 말한 폰을 차례대로 적고, 그 폰으로 바꾸면 안 따라오는 것을 떨어뜨려 봅니다.`,
  }),
  ais: ({ count, weeks, same, pairs }) => ({
    path: "ai/", og: ["ai", "home"], title: `ChatGPT, Claude, Gemini가 권한 효도폰 견주기 | ${NAME}`,
    description: `같은 질문을 ${weeks}주 동안 물었더니, 같은 AI가 일주일 뒤에도 같은 폰을 맨 먼저 말한 적은 ${pairs}번 중 ${same}번입니다. AI ${count}곳이 가장 최근에 한 답을 견줍니다.`,
  }),
  phone: ({ phone: p, dead, seen, talk }) => ({
    path: `phones/${p.id}/`, og: [`phone-${p.id}`, `kind-${p.kind}`],
    title: dead ? `${p.ko} 카카오톡 되나요? 안 깔립니다 | ${NAME}` : `${to(p.ko)} 바꾸면 카톡 대화 옮겨지나요? ${talk ? "옛 폰마다 다릅니다" : "백업해야 합니다"} | ${NAME}`,
    description: dead ? `${topic(p.ko)} 안드로이드 ${p.os} 폰이라 카카오톡을 깔 수 없습니다.${seen} 바꾸기 전에 챙길 것을 확인하세요.` : `갤럭시, 다른 안드로이드, 아이폰에서 ${to(p.ko)} 바꿀 때 카톡 대화, 사진, 교통카드, 인증서가 따라오는지 표로 정리했습니다.${seen}`,
  }),
  phones: ({ weeks, answers, count }) => ({
    path: "phones/", og: "phones", title: `AI가 권한 휴대폰 ${count}종, 폰마다 안 따라오는 것 | ${NAME}`,
    description: `최근 ${weeks}주 AI 답 ${num(answers)}편에서 자주 권한 휴대폰 ${count}종입니다. 이름을 찾아 누르면 바꿀 때 무엇이 떨어지는지 보입니다.`,
  }),
  brand: ({ brand: b, weeks, answers }) => ({
    path: `brands/${b.id}/`, og: `brand-${b.id}`, title: `AI가 권한 ${b.ko} 폰 ${b.list.length}종, 바꾸면 떨어지는 것 | ${NAME}`,
    description: `최근 ${weeks}주 AI 답 ${num(answers)}편 중 ${num(b.answers)}편이 ${b.ko} 폰을 권했습니다. ${top(b.list.map((p) => [p.ko, p.answers]))}. 갤럭시에서 바꿀 때 안 따라오는 것을 폰마다 적었습니다.`,
  }),
  brands: ({ rows, weeks, answers }) => ({
    path: "brands/", og: ["brands", "phones"], title: `AI가 권한 휴대폰 브랜드 ${rows.length}곳 | ${NAME}`,
    description: `최근 ${weeks}주 AI 답 ${num(answers)}편에서 브랜드마다 몇 편이 권했는지 셌습니다. ${top(rows.map((b) => [b.ko, b.answers]))}.`,
  }),
  question: ({ question: q, nick, rows, ais }) => ({
    path: `questions/${q.slug}/`, og: [`q-${q.slug}`], title: `AI가 권한 ${nick} ${rows.length}종, 바꾸면 떨어지는 것 | ${NAME}`,
    description: `“${q.text}”에 AI ${ais}곳이 한 답 ${q.answers}편에서 폰 ${rows.length}종을 찾았습니다. ${top(rows.map((r) => [r.p.ko, r.n]))}. 폰마다 새로 바꿀 때 안 따라오는 것을 확인하세요.`,
  }),
  questions: ({ count, answers }) => ({
    path: "questions/", og: ["questions", "home"], title: `AI에게 물은 휴대폰 질문 ${count}개 | ${NAME}`,
    description: `휴대폰을 추천해 달라는 질문 ${count}개에 AI가 한 답 ${answers}편에서 폰 이름을 세고, 폰마다 바꿀 때 안 따라오는 것을 붙였습니다.`,
  }),
  week: ({ first, week, day, date, lead }) => ({ path: `weeks/${week}/`, og: [`week-${week}`, "weeks"], title: `${day} 주, ${first ? "AI가 권한 휴대폰" : "휴대폰 추천 답에서 바뀐 것"} | ${NAME}`, description: `${date} 주에 ${lead}` }),
  weeks: ({ date, lead }) => ({ path: "weeks/", og: "weeks", title: `이번 주 휴대폰 추천, AI 답에서 바뀐 것 | ${NAME}`, description: `${date} 주. ${lead} 월요일마다 새로 셉니다.` }),
  folder: ({ ok, no, count }) => ({
    path: "folder-phones/", og: "folder-phones", title: `버튼 폴더폰, 카톡 되는 것과 안 되는 것 | ${NAME}`,
    description: `${topic(no)} 카톡이 안 깔리고 ${topic(ok)} 깔립니다. AI가 부모님께 권한 버튼 폴더폰 ${count}종을 카카오톡, 신분증, 안드로이드 버전으로 견줬습니다.`,
  }),
  pour: () => ({
    path: "pour/", og: "pour", title: `두 화면 맞대기: 떨어지는 것을 휴대폰으로 받기 | ${NAME}`,
    description: "옛 폰이나 컴퓨터 화면 아래에 새 폰을 대면, 따라오는 것만 새 폰에 들어가고 안 들어온 것은 그 폰에 챙길 것으로 남습니다. 앱도 가입도 연결도 필요 없습니다.",
  }),
  catch: () => ({
    path: "catch/", og: ["catch", "pour"], title: `이 휴대폰으로 받기 | ${NAME}`,
    description: "위에 있는 화면에서 떨어지는 연락처, 사진, 카톡 대화 가운데 새 폰으로 따라오는 것만 이 휴대폰에 들어옵니다.",
  }),
  about: () => ({ path: "about/", og: ["about", "home"], title: `세는 법과 한계 | ${NAME}`, description: `${subj(NAME)} AI 답변을 세는 법, 따라오는 것과 떨어지는 것을 나눈 근거, 확인하지 못한 것을 적었습니다.` }),
  lost: () => ({ path: "404.html", file: "404.html", lost: true, title: `찾는 쪽이 없습니다 | ${NAME}`, description: "주소가 바뀌었거나 잘못 적혔습니다." }),
};

// 모든 쪽의 <head>에 들어가는 제목, 설명, 대표 주소, 공유 그림. 없는 주소에서 열리는 쪽만 검색에서 뺀다.
export const head = ({ title, description, url, image, lost }) => `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${lost ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${NAME}"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}">
${image ? `<meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image">` : ""}`;
