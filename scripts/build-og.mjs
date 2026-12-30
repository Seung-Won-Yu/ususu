// 공유할 때 보이는 그림(og/*.jpg)을 사이트와 같은 장면과 스타일로 Chrome에서 그린다. macOS에서 돌린다(sips로 JPEG를 만든다).
// 매주 바뀌는 편수는 그림에 넣지 않는다. 틀린 그림이 되기 때문이다. 새로 나온 폰처럼 그림이 없는 쪽은 build-site가 종류별 그림이나 첫 화면 그림을 쓴다.
import { createServer } from "node:http"; import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os"; import { join } from "node:path"; import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process"; import { promisify } from "node:util";
import { FROMS, askLine, follow, headline, noTalk, subj } from "../src/rules.js"; import { BRANDS } from "../src/brands.js"; import { pickOf } from "../src/picks.js"; import { still } from "../src/scene.js"; import { changes, date } from "../src/view.js";
const run = promisify(execFile), CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", src = fileURLToPath(new URL("../src/", import.meta.url)), TYPE = { css: "text/css", js: "text/javascript", webp: "image/webp" };
const gr = JSON.parse(await readFile(new URL("../data/genrank.json", import.meta.url), "utf8")), out = fileURLToPath(new URL("../og/", import.meta.url));
const FALL = '<span class="fall"><i>우</i><i>수</i><i>수</i></span>', byId = Object.fromEntries(gr.phones.map((p) => [p.id, p])), from = FROMS[0];
const html = (phone, lines, ask = askLine(from, phone)) => `<!doctype html><html lang="ko"><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Asta+Sans:wght@400..800&display=block"><link rel="stylesheet" href="/style.css"><style>
body{position:relative;width:1200px;height:630px;overflow:hidden;background:var(--night);color:var(--lit)}.brand{position:absolute;left:64px;bottom:48px;font-size:42px}.words{position:absolute;left:64px;top:72px;width:640px}.words p{font-size:32px;font-weight:600;line-height:1.4;letter-spacing:-0.02em}.words h1{margin-top:14px;font-size:112px;font-weight:800;line-height:1.14;letter-spacing:-0.045em}.words h1 span{display:block}.scene.scene{position:absolute;right:40px;bottom:44px;width:560px;height:540px}.label{font-size:19px}</style>
<body><div class="words"><p>${ask}</p><h1>${lines.map((l) => `<span>${l}</span>`).join("")}</h1></div><p class="brand">${FALL}</p>${still(560, 540, { from, phone, items: follow(from.id, phone) }, "g")}
<script type="module">import { Stage } from "/scene.js"; import { Studio } from "/studio.js"; const canvas = document.createElement("canvas"); canvas.className = "studio"; document.body.prepend(canvas);
const studio = new Studio(canvas); if (!studio.ok) throw new Error("WebGL2를 쓸 수 없습니다."); new Stage(document.querySelector("svg.scene"), { calm: true, studio }).load(${JSON.stringify({ from, phone, items: follow(from.id, phone), done: [] })}, { still: true });</script>`;
const kindOf = (ko) => ({ id: "new", ko, kind: "galaxy" });
const one = (p) => html(p, headline(follow(from.id, p))), kind = (id, ko, k) => { const p = { id, ko, kind: k }; return html(p, headline(follow(from.id, p))); };
// 두 화면 맞대기는 두 휴대폰이 맞닿은 자리를 크게 보여 준다.
const pair = (ask, lines) => `<!doctype html><html lang="ko"><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Asta+Sans:wght@400..800&display=block"><link rel="stylesheet" href="/style.css"><style>
body{position:relative;width:1200px;height:630px;overflow:hidden;background:#cfe0d6;color:var(--ink)}img{position:absolute;right:-36px;top:-292px;width:760px}.brand{position:absolute;left:64px;bottom:48px;font-size:42px}.words{position:absolute;left:64px;top:72px}.words p{font-size:32px;font-weight:600;letter-spacing:-0.02em}.words h1{margin-top:14px;font-size:92px;font-weight:800;line-height:1.16;letter-spacing:-0.045em}</style>
<body><img src="/pictures/pair-phone.webp" alt=""><div class="words"><p>${ask}</p><h1>${lines.join("<br>")}</h1></div><p class="brand">${FALL}</p>`;
// 주마다 그 주에만 있던 일을 보여 준다. 지난주 답에 없던 폰 하나이고, 첫 주는 가장 많이 권한 폰이다. 지나간 주의 답은 바뀌지 않아 그림에 적어도 된다.
const weekly = gr.weekly.map((w, i) => { const prev = gr.weekly[i + 1], c = changes(w, prev, gr), p = (prev ? c.fresh : [...c.fresh].sort((a, b) => b.n - a.n)).map((x) => x.p).find((x) => x.kind !== "button"), cut = p ? p.ko.indexOf(" ") : 0;
  return p && [`week-${w.week}`, html(p, cut > 0 ? [p.ko.slice(0, cut), p.ko.slice(cut + 1)] : [p.ko], prev ? `${date(w.week)} 주, 지난주 답에 없던 폰` : `${date(w.week)} 주, AI가 가장 많이 권한 폰`)]; }).filter(Boolean);
const jobs = [
  ...weekly,
  ["pour", pair("옛 폰 아래에 새 폰을 대면", ["따라오는", "것만", "들어갑니다"])], ["catch", pair("위 화면 아래에 이 폰을 대면", ["안 온 것만", "챙길 것으로", "남습니다"])],
  // AI마다의 그림. 그 주의 폰 이름은 바뀌므로 글에 넣지 않는다.
  ["ai", html(kindOf("새 폰"), ["AI마다", "권한 폰이", "다릅니다"], "“부모님 쓰시기 좋은 효도폰 추천해 줘”")],
  ...gr.picks.ais.map((a) => [a, pickOf(gr, a.id)?.phone]).filter(([, p]) => p).map(([a, p]) => [`ai-${a.id}`, html(p, a.ko.includes(" AI ") ? [a.ko.split(" AI ")[0] + " AI", subj(a.ko.split(" AI ")[1]), "권한 폰"] : [subj(a.ko), "권한 폰으로", "바꾸면"], "“부모님 쓰시기 좋은 효도폰 추천해 줘”")]),
  ["home", one(byId["galaxy-folder2"] ?? gr.phones[0])], ...gr.phones.filter((p) => p.kind !== "button" && (p.answers >= 3 || p.talk || p.keep)).map((p) => [`phone-${p.id}`, one(p)]),
  ["kind-galaxy", kind("g", "새 갤럭시", "galaxy")], ["kind-iphone", kind("i", "아이폰", "iphone")], ["kind-android", kind("a", "다른 안드로이드", "android")],
  ["phones", html(gr.phones[0], ["폰마다", "안 따라오는 것"], "AI가 권한 폰을 이름으로 찾아보세요")], ["brands", html(gr.phones[1], ["브랜드마다", "안 따라오는 것"], "AI가 권한 폰을 브랜드로 모았습니다")], ["questions", html(gr.phones[2], ["AI에게", "휴대폰을", "물었더니"], "질문마다 권한 폰을 셌습니다")], ["about", html(byId["galaxy-folder2"] ?? gr.phones[0], ["세는 법과", "한계"], "따라오는 것과 떨어지는 것을 나눈 근거")],
  ["weeks", html(gr.phones[1], ["이번 주", "바뀐", "AI 추천"], "AI가 권한 폰을 매주 다시 셉니다")],
  ...(byId["style-folder2"] ? [["folder-phones", html(byId["galaxy-folder2"], ["버튼", "폴더폰도", "카톡 되나요"], "되는 폰과 안 되는 폰이 갈립니다")]] : []),
  ...BRANDS.map((b) => [b, gr.phones.find((p) => p.kind !== "button" && b.test(p) && !noTalk(follow(from.id, p)))]).filter(([, p]) => p).map(([b, p]) => [`brand-${b.id}`, html(p, b.ko.length > 2 ? [b.ko, "폰으로", "바꾸면"] : [`${b.ko} 폰으로`, "바꾸면", "떨어지는 것"], b.ko.length > 2 ? "떨어지는 것을 모아 봤습니다" : "AI가 권한 폰을 모아 봤습니다")]),
  ...gr.questions.map((q, i) => [`q-${q.slug}`, html(byId[Object.keys(q.phones).find((id) => byId[id].talk === "no") ?? Object.keys(q.phones)[0]], [["효도폰", "바꾸면", "떨어지는 것"], ["가성비 폰", "바꾸면", "떨어지는 것"], ["카메라 폰", "바꾸면", "떨어지는 것"], ["폴더블폰", "바꾸면", "떨어지는 것"], ["새 폰으로", "바꾸면", "떨어지는 것"]][i], "AI가 권한 폰을 모아 봤습니다")]),
];
const server = createServer(async (q, r) => { const name = q.url.slice(1), job = jobs.find(([id]) => id === name); if (job) return r.writeHead(200, { "content-type": "text/html" }).end(job[1]); const b = await readFile(join(src, name)).catch(() => null); r.writeHead(b ? 200 : 404, { "content-type": TYPE[name.split(".").pop()] ?? "text/plain" }).end(b ?? ""); });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
await mkdir(out, { recursive: true }); const tmp = await mkdtemp(join(tmpdir(), "ususu-og-")), only = process.argv.find((a) => a.startsWith("--only="))?.slice(7), queue = jobs.filter(([id]) => !only || id.includes(only)), total = queue.length;
await Promise.all(Array.from({ length: 3 }, async (_, n) => {
  for (let job; (job = queue.shift()); ) { const [id] = job, png = join(tmp, `${id}.png`);
    await run(CHROME, ["--headless=new", "--hide-scrollbars", `--user-data-dir=${join(tmp, `chrome-${n}`)}`, "--virtual-time-budget=6000", "--window-size=1200,630", `--screenshot=${png}`, `http://127.0.0.1:${server.address().port}/${id}`], { timeout: 60000 });
    await run("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "80", png, "--out", join(out, `${id}.jpg`)]); }
}));
server.close(); await rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); console.log(`${total}장을 그렸습니다.`);
