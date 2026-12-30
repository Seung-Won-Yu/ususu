// 새 주, 빠진 폰, 오래된 원본처럼 매주 갱신에서 생길 수 있는 일을 사본에서 흉내 낸다.
import test from "node:test"; import assert from "node:assert/strict"; import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"; import { existsSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { fileURLToPath } from "node:url"; import { execFile } from "node:child_process"; import { promisify } from "node:util";
const run = promisify(execFile), ROOT = fileURLToPath(new URL("..", import.meta.url)), SLUG = "electronics-phones-best-general-4", AI = ["가", "나"];
const answer = (names, text = "좋은 폰입니다") => ({ status: "ok", response_text: text, entities: names.map(([slug, name]) => ({ slug, name })) });
async function stage(weeks) {
  const dir = await mkdtemp(join(tmpdir(), "ususu-")); for (const f of ["src", "scripts", "data/guide.json", "data/phones.json", "data/reviewed.json", "data/genrank.json", "data/asked.json"]) await cp(join(ROOT, f), join(dir, f), { recursive: true });
  for (const [week, list] of Object.entries(weeks)) { await mkdir(join(dir, "data/raw", week, "q"), { recursive: true }); await writeFile(join(dir, "data/raw", week, "q", `${SLUG}.json`), JSON.stringify({ question: { text: "효도폰 추천해 줘" }, models: AI.map((name, i) => ({ model_id: i, name })), responses: list.map((r, i) => ({ ...r, model_id: i })) })); }
  return { dir, data: async () => JSON.parse(await readFile(join(dir, "data/genrank.json"), "utf8")), go: (f) => run(process.execPath, [join(dir, "scripts", f)], { env: { ...process.env, SITE_URL: "https://x.test/ususu" } }), page: (p) => readFile(join(dir, "dist", p), "utf8"), done: () => rm(dir, { recursive: true, force: true }) };
}
test("새 주에 읽지 않은 답이 있으면 읽은 수와 나눠 센다", async () => {
  const s = await stage({ "2099-01-04": [answer([["samsung-galaxy-folder2", "갤럭시 폴더2"]]), answer([["a", "갤럭시 A17"]])] }), { stdout } = await s.go("build-data.mjs"), f = (await s.data()).phones.find((p) => p.id === "galaxy-folder2");
  assert.match(stdout, /판정해야 할 답 1편/); assert.equal(f.best.n, 1); assert.equal(f.best.read, 0); await s.go("build-site.mjs"); assert.match(await s.page("index.html"), /아직 원문을 읽지 않아/); await s.done();
});
test("폴더2가 답에서 빠져도 이미 보낸 주소가 열리고, 첫 화면은 효도폰 질문의 폰이다", async () => {
  const s = await stage({ "2099-01-04": [answer([["a", "갤럭시 A17"]]), answer([["a", "갤럭시 A17"]])] }); await s.go("build-data.mjs"); await s.go("build-site.mjs");
  assert.match(await s.page("phones/galaxy-folder2/index.html"), /권하지 않은 폰입니다/); assert.ok(existsSync(join(s.dir, "dist/phones/galaxy-s26-ultra/index.html"))); const home = await s.page("index.html"); assert.match(home, /갤럭시 A17/); assert.doesNotMatch(home, /undefined|NaN/); await s.done();
});
test("가진 원본이 지금 숫자보다 오래됐으면 덮어쓰지 않는다", async () => {
  const s = await stage({ "2020-01-05": [answer([["a", "갤럭시 A17"]]), answer([["a", "갤럭시 A17"]])] }), was = JSON.stringify(await s.data()); await s.go("build-data.mjs"); assert.equal(JSON.stringify(await s.data()), was); await s.done();
});
test("모든 쪽이 제목·설명을 따로 갖고, 안쪽 링크가 끊기지 않고, 키가 섞이지 않는다", async () => {
  const s = await stage({}); await s.go("build-site.mjs"); const urls = [...(await s.page("sitemap.xml")).matchAll(/<loc>https:\/\/x\.test\/ususu\/([^<]*)/g)].map((m) => m[1]), titles = new Set(), notes = new Set(); assert.ok(urls.length > 40);
  for (const u of urls) { const h = await s.page(`${u}index.html`); titles.add(h.match(/<title>([^<]*)/)[1]); notes.add(h.match(/name="description" content="([^"]*)/)[1]); assert.doesNotMatch(h, /undefined|NaN|\[object|grk_|style="/, u); assert.equal(h.match(/<h1/g).length, 1); assert.match(h, /GenRank\.com/);
    for (const [, href] of h.matchAll(/href="(?!https?:|#)([^"]*)"/g)) { const t = new URL(href, `https://x.test/ususu/${u}`).pathname.replace("/ususu/", ""); assert.ok(existsSync(join(s.dir, "dist", t.endsWith("/") || !t ? `${t}index.html` : t)), `${u} → ${href}`); } }
  assert.equal(titles.size, urls.length); assert.equal(notes.size, urls.length); assert.match(await s.page("404.html"), /href="\/ususu\/assets\/style\.css"/); await s.done();
});
test("브랜드, 주, 질문, 폰마다 주소가 있고 쪽마다 제 공유 그림을 단다", async () => {
  const s = await stage({}); await cp(join(ROOT, "og"), join(s.dir, "og"), { recursive: true }); await s.go("build-site.mjs"); const d = await s.data(), map = await s.page("sitemap.xml"), has = (p) => assert.ok(map.includes(`<loc>https://x.test/ususu/${p}</loc>`), p);
  for (const b of d.brands) has(`brands/${b.id}/`); for (const w of d.weekly) has(`weeks/${w.week}/`); for (const q of d.questions) has(`questions/${q.slug}/`); has("phones/"); has("folder-phones/"); has("pour/"); has("catch/");
  for (const p of ["", "phones/", "brands/", "questions/", "weeks/", "folder-phones/", "pour/", ...d.phones.filter((x) => x.page).map((x) => `phones/${x.id}/`), ...d.brands.map((b) => `brands/${b.id}/`), ...d.questions.map((q) => `questions/${q.slug}/`), ...d.weekly.map((w) => `weeks/${w.week}/`)]) assert.match(await s.page(`${p}index.html`), /genrank\.com\/ko-kr\/[qec]\/[a-z0-9]/, `${p}에 GenRank.com의 구체적인 쪽으로 가는 링크가 있다`);
  for (const [, u] of map.matchAll(/<loc>https:\/\/x\.test\/ususu\/([^<]*)/g)) { const img = (await s.page(`${u}index.html`)).match(/property="og:image" content="https:\/\/x\.test\/ususu\/([^"]+)"/)?.[1]; assert.ok(img && existsSync(join(s.dir, "dist", img)), `${u} → ${img}`); }
  const m = JSON.parse(await s.page("manifest.webmanifest")); for (const i of m.icons) assert.ok(existsSync(join(s.dir, "dist", i.src)), i.src); await s.done();
});
test("AI마다 주소가 있고, 첫 화면에서 그 주소로 갈 수 있다", async () => {
  const s = await stage({}); await s.go("build-site.mjs"); const d = await s.data(), home = await s.page("index.html"), map = await s.page("sitemap.xml"); assert.match(await s.page("ai/index.html"), /data-slide/);
  for (const a of d.picks.ais.filter((x) => x.weeks[0])) { assert.ok(home.includes(`href="ai/${a.id}/"`), a.id); assert.ok(map.includes(`/ai/${a.id}/</loc>`), a.id); assert.match(await s.page(`ai/${a.id}/index.html`), new RegExp(`data-pick="${a.id}"`)); } await s.done();
});
test("옮길 것마다 그림이 있고, 입체 장면과 조각 그림이 배포 파일에 들어간다", async () => {
  const { SHAPE } = await import("../src/glyphs.js"), { ITEMS } = await import("../src/rules.js"); for (const i of ITEMS) assert.match(SHAPE[i.id] ?? "", /^M/i, i.id);
  const { readFile } = await import("node:fs/promises"), css = (await Promise.all(["style", "phone"].map((n) => readFile(new URL(`../src/${n}.css`, import.meta.url), "utf8")))).join("");
  for (const [, f] of css.matchAll(/url\("(pictures\/[^"]+)"\)/g)) assert.ok((await readFile(new URL(`../src/${f}`, import.meta.url))).length > 1000, f);
  assert.match(await readFile(new URL("../src/app.js", import.meta.url), "utf8"), /from "\.\/studio\.js"/);
});
