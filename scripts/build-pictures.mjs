// 첫 화면과 같은 렌더러로 그림 두 장을 찍고, 홈 화면에 놓을 아이콘 세 장을 그려 src/pictures에 둔다.
// tiles.webp: 글 옆에 놓는 조각. 가로는 옮길 것 여덟 가지, 위는 노랑(안 따라옴), 아래는 하양(따라옴). pile.webp: 하위 쪽 머리에 놓는 조각 더미.
// 재질이나 그림 모양을 고쳤을 때만 다시 돌린다. Chrome이 필요하다.
import { createServer } from "node:http"; import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os"; import { join } from "node:path"; import { execFile } from "node:child_process"; import { promisify } from "node:util"; import { fileURLToPath } from "node:url";
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", src = fileURLToPath(new URL("../src/", import.meta.url)), S = 240;
const page = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Asta+Sans:wght@400..800&display=block"><body><script type="module">
import { Studio } from "/studio.js"; import { World, box } from "/world.js"; import { THING } from "/things.js"; import { ITEMS } from "/rules.js"; const S = ${S}, sheet = Object.assign(document.createElement("canvas"), { width: S * 8, height: S * 2 }), g = sheet.getContext("2d"), c = document.createElement("canvas"), studio = new Studio(c, { alpha: true });
for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const x = i * S, y = r * S; const o = THING[ITEMS[i].id], t = S * Math.min(.8 / o.w, .68 / o.h), foot = S * .47 + o.h * t * .5; g.save(); g.filter = "blur(6px)"; g.fillStyle = "rgb(18 33 27 / .3)"; g.beginPath(); g.ellipse(x + S * .52, y + foot + S * .035, o.w * t * .42, S * .026, 0, 0, 7); g.fill(); g.restore(); studio.portrait(i, 1 - r, S); g.drawImage(c, x, y, S, S); }
await document.fonts.load("700 40px 'Asta Sans'", "카톡 대화");
const W = 1240, H = 820, t = 188, floor = H - 150, w = new World(), end = [box(-60, 0, 560, 4000), box(W + 60, 0, 160, 4000), box(W / 2, floor + 100, 4000, 200)]; end.forEach((b) => w.add(b));
const fall = [["talk", 470, floor - 130, .02], ["talkpics", 830, floor - 150, -.06], ["transit", 1010, floor - 460, .1], ["idcard", 520, floor - 420, -.12], ["bank", 1050, floor - 160, .1]].map(([id, x, y, a]) => w.add(box(x, y, THING[id].w * t, THING[id].h * t, { a, mass: 1, friction: .5, bounce: .05, tone: 1, form: 1, item: { id } })));
for (let i = 0; i < 900; i++) w.step(1 / 120); 
const big = new Studio(document.createElement("canvas"), { alpha: true }); big.pile(fall, t, W, H, floor);
const icon = (n) => { const c = Object.assign(document.createElement("canvas"), { width: n, height: n }), g = c.getContext("2d"), part = (x, y, a, color) => { g.save(); g.translate(x, y); g.rotate((a * Math.PI) / 180); g.fillStyle = color; g.beginPath(); g.roundRect(-9.5, -9.5, 19, 19, 5); g.fill(); g.restore(); }; g.scale(n / 64, n / 64); g.fillStyle = "#0f4636"; g.fillRect(0, 0, 64, 64); part(22.5, 21, 0, "#fff"); part(41.5, 42, 16, "#ffc400"); return "@@icon-" + n + " " + c.toDataURL("image/png"); };
document.body.textContent = [180, 192, 512].map(icon).join("") + "@@tiles " + sheet.toDataURL("image/webp", .92) + "@@pile " + big.canvas.toDataURL("image/webp", .9) + "@@";</script>`;
const server = createServer(async (q, r) => { if (q.url === "/") return r.writeHead(200, { "content-type": "text/html" }).end(page); const b = await readFile(join(src, q.url.slice(1))).catch(() => null); r.writeHead(b ? 200 : 404, { "content-type": "text/javascript" }).end(b ?? ""); });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok)); const tmp = await mkdtemp(join(tmpdir(), "ususu-pic-"));
const { stdout } = await promisify(execFile)(CHROME, ["--headless=new", `--user-data-dir=${tmp}`, "--virtual-time-budget=8000", "--dump-dom", `http://127.0.0.1:${server.address().port}/`], { maxBuffer: 1 << 25, timeout: 50000 });
server.close(); await rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
const shots = [...stdout.matchAll(/@@([\w-]+) data:image\/(webp|png);base64,([^@]+)/g)]; if (shots.length !== 5) throw new Error(`그림을 찍지 못했습니다.\n${stdout.slice(0, 400)}`);
await mkdir(join(src, "pictures"), { recursive: true }); for (const [, name, type, data] of shots) { const buf = Buffer.from(data, "base64"); await writeFile(join(src, `pictures/${name}.${type}`), buf); console.log(`${name}.${type} ${Math.round(buf.length / 1024)}KB`); }
