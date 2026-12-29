// 쏟은 결과를 그림 한 장(1080×1440)으로 만든다. 첫 화면과 같은 렌더러로 장면을 그리고 그 위에 글을 얹는다.
import { ITEMS, askLine, falls, headline, lead } from "./rules.js";
import { range } from "./view.js";
import { rested } from "./scene.js";
import { Studio } from "./studio.js";
import { plan } from "./pour.js";
const W = 1080, H = 1440, SIDE = 72, FOOT = 112, SCALE = W / 390, FONT = '"Asta Sans", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
let studio; // 말을 고칠 때마다 다시 그리므로 그래픽 장치는 하나를 두고 쓴다

// 낱말 단위로 줄을 바꾼다.
function lines(g, text, width) { const out = [""]; for (const w of text.split(" ")) { const next = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (g.measureText(next).width > width && out.at(-1)) out.push(w); else out[out.length - 1] = next; } return out; }

// 폭 390px 휴대폰의 장면을 그대로 크게 찍는다. WebGL2를 못 쓰면 미리 찍어 둔 조각 그림을 늘어놓는다.
async function scene(g, S, tiles) {
  studio ??= new Studio(document.createElement("canvas"), { alpha: true });
  if (!studio.ok || studio.gl.isContextLost()) return flat(g, S, tiles);
  const h = 292, view = { x: 14, y: (H - FOOT) / SCALE - h, W: 390, H: H / SCALE }, p = plan(390 - view.x * 2, h, S.phone.flip, false);
  studio.sharp = SCALE / Math.min(devicePixelRatio || 1, 2); studio.load(p, S.from, S.phone, view); studio.draw(rested(p, S.items, S.done)); g.drawImage(studio.canvas, 0, 0, W, H);
}
async function flat(g, S, tiles) {
  const base = g.createLinearGradient(0, 0, 0, H); base.addColorStop(0, "#1c2b25"); base.addColorStop(1, "#3d5f52"); g.fillStyle = base; g.fillRect(0, 0, W, H);
  const img = new Image(); img.src = tiles; await img.decode(); const list = falls(S.items), per = list.length > 4 ? 3 : 2, s = 330, step = (W - SIDE * 2 - s) / 2, cell = img.height / 2, rows = Math.ceil(list.length / per); g.canvas.dataset.flat = "";
  list.forEach((i, n) => g.drawImage(img, ITEMS.findIndex((x) => x.id === i.id) * cell, 0, cell, cell, SIDE + (n % per) * step, H - FOOT - 24 - (rows - ((n / per) | 0)) * 290, s, s));
}

export async function card(S, { tiles, address }) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  await Promise.all([800, 600, 500].map((w) => document.fonts?.load(`${w} 40px ${FONT}`, "우수수 안 깔립니다 1"))).catch(() => {});
  await scene(g, S, tiles);
  // 글이 놓이는 위쪽은 어둡게 눌러 어느 폰을 골라도 읽힌다.
  const shade = g.createLinearGradient(0, 0, 0, 640); shade.addColorStop(0, "rgb(20 32 27 / 0.8)"); shade.addColorStop(0.7, "rgb(20 32 27 / 0.45)"); shade.addColorStop(1, "rgb(20 32 27 / 0)"); g.fillStyle = shade; g.fillRect(0, 0, W, 640);
  let y = 112; const write = (text, weight, size, step, tight, color = "#f4f7f4") => { g.fillStyle = color; g.font = `${weight} ${size}px ${FONT}`; g.letterSpacing = `${size * tight}px`; for (const l of lines(g, text, W - SIDE * 2)) { g.fillText(l, SIDE, y); y += step; } };
  write(`부모님 폰을 ${askLine(S.from, S.phone)}`, 600, 42, 58, -0.02);
  y += 88; for (const l of headline(S.items)) write(l, 800, 132, 144, -0.045);
  y -= 66; write(lead(S.phone, S.items, { weeks: S.data.weeks.length }).slice(0, 2).join(" "), 500, 36, 54, -0.01, "#d3ded7");
  g.fillStyle = "#0f4636"; g.fillRect(0, H - FOOT, W, FOOT); g.fillStyle = "#fff"; g.font = `800 46px ${FONT}`; g.letterSpacing = "0px"; g.textAlign = "center";
  [["우", 0, 0], ["수", 4, 0], ["수", 11, 9]].forEach(([ch, dy, turn], i) => { g.save(); g.translate(SIDE + i * 43 + 21, H - 42 + dy); g.rotate((turn * Math.PI) / 180); g.fillText(ch, 0, 0); g.restore(); });
  g.textAlign = "right"; g.font = `600 27px ${FONT}`; g.fillText(address.replace(/\/$/, ""), W - SIDE, H - 62); g.fillStyle = "#c3d6cc"; g.font = `500 23px ${FONT}`; g.fillText(`출처: GenRank.com, ${range(S.data.weeks, true)}`, W - SIDE, H - 28);
  return c;
}
export const blobOf = (c) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("그림을 만들지 못했습니다."))), "image/png"));
