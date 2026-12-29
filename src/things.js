// 폰 밖으로 나온 것은 앱 단추가 아니라 물건이다. 말풍선, 인화한 사진, 카드, 신분증, 증서의 크기와 재질과 앞면 그림을 정한다.
// 크기의 단위는 새 폰에 꽂히는 조각의 한 변(t)이다. d는 두께, r은 모서리, b는 모깎기다.
// mat은 재질이다: [비치는 빛의 번짐, 비치는 세기, 종이 결, 휜 정도]. 카드는 코팅한 플라스틱, 사진은 인화지, 증서와 편지는 종이다.
import { SHAPE } from "./glyphs.js";
const PLASTIC = [0.1, 1, 0, 0.012], GLOSSY = [0.13, 0.9, 0, 0.11], PAPER = [0.5, 0.32, 1, 0.075];
const card = { w: 1.56, h: 0.98, d: 0.058, r: 0.1, b: 0.018, mat: PLASTIC }, print = { w: 1.12, h: 1.34, d: 0.03, r: 0.022, b: 0.01, mat: GLOSSY };
export const THING = {
  contacts: { ...card, d: 0.04, r: 0.05, mat: PAPER }, photos: print, sms: { w: 1.5, h: 1, d: 0.05, r: 0.035, b: 0.016, mat: PAPER },
  talk: { w: 2.16, h: 1.16, d: 0.3, r: 0.36, b: 0.13, tail: 0.17, mat: [0.22, 0.9, 0, 0] }, talkpics: print,
  transit: card, idcard: card, bank: { w: 1.14, h: 1.42, d: 0.03, r: 0.022, b: 0.01, mat: PAPER },
};
// 말풍선에 적는 말. 부모님이 실제로 보낸 말을 적으면 그 말이 떨어진다(app.js의 보내기 창).
export const SAY = { line: "밥은 먹었니?", under: "따뜻하게 입고 다녀" }, SAID = { ...SAY };
export const speak = (line) => Object.assign(SAY, line ? { line, under: "" } : SAID);

// 앞면은 색 대신 농도로 그린다. 빨강은 먹, 초록은 밝은 곳, 파랑은 그늘이고 검정은 바탕색 그대로다. 바탕색은 studio.js가 정한다.
const ink = (a = 1) => `rgb(255 0 0 / ${a})`, pale = (a = 1) => `rgb(0 255 0 / ${a})`, shade = (a = 1) => `rgb(0 0 255 / ${a})`;
const each = (g, cell, draw) => Object.keys(THING).forEach((id, i) => { const { w, h } = THING[id]; g.save(); g.translate((i % 4) * cell, (i >> 2) * cell); g.beginPath(); g.rect(0, 0, cell, cell); g.clip(); g.scale(cell / (w * 100), cell / (h * 100)); draw[id]?.(w * 100, h * 100); g.restore(); });
const tools = (g, font) => ({
  bar: (x, y, w, h, r = h / 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); },
  dot: (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); },
  ring: (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); },
  say: (text, x, y, size, weight = 700, align = "left", gap = -0.03) => { g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.letterSpacing = `${size * gap}px`; g.fillText(text, x, y); },
  icon: (id, x, y, size) => { g.save(); g.translate(x, y); g.scale(size / 24, size / 24); g.fill(new Path2D(SHAPE[id]), "evenodd"); g.restore(); },
  fade: (x0, y0, x1, y1, ...stops) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => f.addColorStop(at, c)); return f; },
  glow: (x, y, r, ...stops) => { const f = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([at, c]) => f.addColorStop(at, c)); return f; },
  line: (...pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); },
  // 보안 인쇄의 가는 물결. 위조를 막으려고 신분증과 증서에 넣는 무늬다.
  waves: (x0, x1, y0, n, step, high, long) => { for (let k = 0; k < n; k++) { g.beginPath(); for (let x = x0; x <= x1; x += 1.5) { const y = y0 + k * step + Math.sin(x / long + k * 0.34) * high * Math.cos(x / (long * 2.7) + k * 0.12); x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } },
  rosette: (x, y, r, n, deep) => { for (let k = 0; k < 5; k++) { g.beginPath(); for (let a = 0; a <= 6.3; a += 0.02) { const q = r * (1 - k * 0.12) * (1 + deep * Math.sin(a * n + k * 0.9)); g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.stroke(); } },
});
// 노선도의 길. 카드 앞면과 눌러 새긴 자국이 같은 길을 쓴다.
const ROUTES = [["pale", 0.75, 5.2, [[60, 104], [60, 78], [84, 54], [160, 54]], [[84, 54], [146, 54]]], ["shade", 0.85, 5.2, [[-4, 66], [36, 66], [62, 40], [104, 40], [130, 66], [130, 104]], [[36, 66], [130, 84]]], ["ink", 0.95, 5.2, [[26, 104], [26, 88], [38, 78], [104, 78], [126, 56], [126, 30], [146, 10], [146, -4]], [[56, 78], [104, 78], [126, 40]]]];
const route = (g, pts, r = 9) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.arcTo(...pts[i], ...pts[i + 1], r); g.lineTo(...pts.at(-1)); g.stroke(); };
const SEAL = [57, 112];
const seal = (g, [x, y], r, teeth = 26) => { g.beginPath(); for (let i = 0; i <= teeth * 2; i++) { const a = (i / teeth) * Math.PI, q = i % 2 ? r * 0.91 : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); };

export function drawThings(g, cell, font) {
  const { bar, dot, ring, say, icon, fade, glow, line, waves, rosette } = tools(g, font);
  // 해 질 녘 바닷가를 걷는 두 사람. 해를 마주 보고 찍어 사람은 검게, 물과 하늘은 밝게 나온다.
  const photo = (w, h, name, flip) => {
    g.fillStyle = pale(0.06); g.fillRect(0, 0, w, h); const x = 6, y = 6, W = w - 12, H = h - 27, sun = [x + W * 0.66, y + H * 0.42], sea = y + H * 0.5;
    g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); if (flip) { g.translate(w, 0); g.scale(-1, 1); }
    g.fillStyle = "#000"; g.fillRect(x, y, W, H);
    g.fillStyle = fade(0, y, 0, sea, [0, shade(0.95)], [0.42, shade(0.35)], [0.75, pale(0.25)], [1, pale(0.8)]); g.fillRect(x, y, W, H);
    g.save(); g.filter = "blur(2.2px)"; for (const [cx, cy, rx, ry, a] of [[22, 25, 30, 2.6, 0.5], [70, 18, 36, 2.2, 0.35], [92, 34, 26, 2, 0.6], [34, 41, 34, 1.6, 0.6], [80, 47, 30, 1.2, 0.7]]) { g.fillStyle = cy < 30 ? shade(a) : pale(a); g.beginPath(); g.ellipse(cx, cy, rx, ry, -0.05, 0, 7); g.fill(); } g.restore();
    g.fillStyle = glow(...sun, W * 0.62, [0, pale(0.75)], [0.2, pale(0.6)], [0.5, pale(0.24)], [1, pale(0)]); g.fillRect(x, y, W, H); g.fillStyle = pale(1); dot(...sun, W * 0.105);
    // 바다. 수평선은 어둡고, 해 아래로 빛길이 난다.
    g.fillStyle = fade(0, sea, 0, y + H * 0.8, [0, shade(0.9)], [0.3, shade(0.72)], [1, shade(0.38)]); g.fillRect(x, sea, W, H);
    const rand = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1; for (let k = 0; k < 70; k++) { const q = rand(k) ** 1.25, yy = sea + 1.2 + q * H * 0.25, off = (rand(k + 90) - 0.5) * (9 + q * 13); g.fillStyle = pale((0.95 - q * 0.6) * (0.5 + 0.5 * rand(k + 7))); g.beginPath(); g.ellipse(sun[0] + off, yy, 1.4 + rand(k + 30) * (2 + q * 3.4), 0.34 + q * 0.3, 0, 0, 7); g.fill(); }
    // 젖은 모래
    const shore = y + H * 0.79; g.fillStyle = fade(0, shore - 4, 0, y + H, [0, ink(0.5)], [0.35, ink(0.72)], [1, ink(0.93)]); g.beginPath(); g.moveTo(x, shore + 2); g.bezierCurveTo(x + W * 0.3, shore - 4, x + W * 0.6, shore + 3, x + W, shore - 3); g.lineTo(x + W, y + H); g.lineTo(x, y + H); g.fill();
    g.strokeStyle = pale(0.85); g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, shore + 1.4); g.bezierCurveTo(x + W * 0.3, shore - 4.6, x + W * 0.6, shore + 2.4, x + W, shore - 3.6); g.stroke();
    g.fillStyle = glow(sun[0], shore + 5, 24, [0, pale(0.5)], [1, pale(0)]); g.fillRect(x, shore - 1, W, 14);
    // 사람. 어른과 아이가 손을 잡고 걷는다.
    const who = (cx, foot, s, kid) => { g.save(); g.translate(cx, foot); g.scale(s, s); g.fillStyle = ink(1); g.strokeStyle = ink(1); g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath(); g.ellipse(0, -43.4, 3.5, 4.2, 0, 0, 7); g.fill(); g.beginPath(); if (kid) { g.ellipse(0, -44.6, 4.3, 3.8, 0, 0, 7); } else { g.ellipse(-0.3, -44.7, 4.1, 4, 0, 0, 7); g.ellipse(-2.9, -42, 2, 2.6, 0.3, 0, 7); } g.fill();
      g.fillRect(-1.4, -40.5, 2.8, 4); g.beginPath(); g.moveTo(-1.6, -38.6); g.bezierCurveTo(-5.4, -38, -6.4, -36.4, -6.4, -33); if (kid) { g.lineTo(-6.8, -19); g.quadraticCurveTo(0, -16.6, 6.8, -19); } else { g.bezierCurveTo(-6, -28, -5, -26, -5.4, -21); g.lineTo(-7.6, -9.5); g.quadraticCurveTo(0, -7, 7.2, -9.5); g.lineTo(5.2, -21); g.bezierCurveTo(5, -26, 6, -28, 6.4, -33); } g.lineTo(6.4, -33); g.bezierCurveTo(6.4, -36.4, 5.4, -38, 1.6, -38.6); g.fill();
      g.lineWidth = kid ? 3.4 : 2.7; line([-2.6, -18], [-3.6, -8], [-4.2, -0.6]); line([2.4, -18], [3.4, -9], [2.2, -1.2]); g.lineWidth = 2.1; line([-4.3, -0.4], [-6, 0]); line([2.2, -0.9], [4, -0.4]); g.restore(); };
    const a = [x + W * 0.33, y + H * 0.93, 0.98], b = [x + W * 0.54, y + H * 0.925, 0.66]; who(...a, false); who(...b, true);
    g.strokeStyle = ink(1); g.lineCap = "round"; g.lineWidth = 2.3; g.beginPath(); g.moveTo(a[0] + 5.6, a[1] - 34.5); g.quadraticCurveTo(a[0] + 9.4, a[1] - 27, (a[0] + b[0]) / 2 + 1, a[1] - 21.5); g.stroke(); g.lineWidth = 1.7; g.beginPath(); g.moveTo(b[0] - 3.7, b[1] - 23); g.lineTo((a[0] + b[0]) / 2 + 1, a[1] - 21.5); g.stroke();
    g.lineWidth = 2.2; line([a[0] - 5.4, a[1] - 34.5], [a[0] - 8.2, a[1] - 26], [a[0] - 7.4, a[1] - 18.5]); g.lineWidth = 1.7; line([b[0] + 3.7, b[1] - 23], [b[0] + 6.4, b[1] - 18]);
    // 젖은 모래에 비친 그림자와 렌즈 가장자리의 어둠
    g.fillStyle = glow(x + W * 0.5, y + H * 0.46, W * 0.92, [0, shade(0)], [0.62, shade(0)], [1, shade(0.6)]); g.fillRect(x, y, W, H); g.restore();
    g.fillStyle = ink(0.86); say(name, x + 1, h - 8, 12.5, 700); g.fillStyle = ink(0.42); bar(w - 24, h - 13, 18, 1.6); bar(w - 18, h - 9.4, 12, 1.6);
  };
  const face = (x, y, w, h) => { // 신분증의 증명사진
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 3); g.clip(); g.fillStyle = fade(x, y, x + w, y + h, [0, pale(0.95)], [1, pale(0.55)]); g.fillRect(x, y, w, h); const cx = x + w / 2, s = w / 40; g.translate(cx, y + h); g.scale(s, s);
    g.fillStyle = ink(0.95); g.beginPath(); g.moveTo(-19, 2); g.bezierCurveTo(-19, -13, -11, -15.5, -5, -17.5); g.lineTo(5, -17.5); g.bezierCurveTo(11, -15.5, 19, -13, 19, 2); g.fill(); g.fillStyle = pale(0.9); g.beginPath(); g.moveTo(-5, -17.6); g.lineTo(0, -9); g.lineTo(5, -17.6); g.fill();
    g.fillStyle = shade(0.62); g.fillRect(-3.6, -24, 7.2, 8); g.fillStyle = ink(0.96); g.beginPath(); g.ellipse(0, -32.5, 10.8, 11.6, 0, 0, 7); g.fill(); g.fillStyle = "rgb(0 150 0)"; g.beginPath(); g.moveTo(-7.6, -33); g.bezierCurveTo(-3, -35, 3, -37.5, 7.6, -33.4); g.bezierCurveTo(8, -26, 4.6, -20.6, 0, -20.4); g.bezierCurveTo(-4.6, -20.6, -8, -26, -7.6, -33); g.fill(); g.restore();
  };
  const art = {
    talk(w, h) { g.fillStyle = fade(0, 0, 0, h, [0, pale(0.16)], [0.55, pale(0)], [1, shade(0.05)]); g.fillRect(0, 0, w, h); g.fillStyle = ink(); if (SAY.under) { say(SAY.line, 24, h * 0.475, 33, 800, "left", -0.045); g.fillStyle = ink(0.92); say(SAY.under, 24, h * 0.755, 21, 600); return; } let size = 38; g.font = `800 ${size}px ${font}`; g.letterSpacing = `${-size * 0.045}px`; size = Math.min(38, (size * (w - 46)) / g.measureText(SAY.line).width); say(SAY.line, w / 2, h * 0.5 + size * 0.36, size, 800, "center", -0.045); },
    talkpics: (w, h) => photo(w, h, "카톡 사진"), photos: (w, h) => photo(w, h, "사진", true),
    transit(w, h) {
      g.fillStyle = fade(0, 0, w, h, [0, pale(0.34)], [0.45, pale(0)], [0.6, shade(0)], [1, shade(0.42)]); g.fillRect(0, 0, w, h);
      g.lineJoin = "round"; g.lineCap = "butt"; for (const [tone, a, wide, pts, stops] of ROUTES) { g.lineWidth = wide; g.strokeStyle = { ink, pale, shade }[tone](a); route(g, pts); for (const [x, y] of stops) { g.fillStyle = tone === "pale" ? ink(1) : pale(1); dot(x, y, 4.6); g.fillStyle = tone === "pale" ? pale(1) : { ink, shade }[tone](1); dot(x, y, 2.5); } }
      g.fillStyle = ink(); say("교통카드", 11, 25, 19, 800, "left", -0.045);
      g.lineCap = "round"; g.lineWidth = 2.4; g.strokeStyle = ink(0.95); for (const r of [4.5, 9, 13.5]) { g.beginPath(); g.arc(98, 18.5, r, -0.72, 0.72); g.stroke(); }
    },
    idcard(w, h) {
      g.fillStyle = fade(0, 0, w, h, [0, pale(0.3)], [0.6, pale(0.1)], [1, pale(0)]); g.fillRect(0, 0, w, h); g.lineWidth = 0.55; g.strokeStyle = shade(0.42); waves(0, w, 24, 26, 3, 5.5, 13);
      g.fillStyle = ink(0.95); g.fillRect(0, 0, w, 21); g.fillStyle = pale(0.96); say("신분증", 10, 15.4, 13.5, 800, "left", 0.02); g.fillStyle = pale(0.5); bar(w - 42, 8.6, 32, 3.6);
      face(10, 29, 43, 58); g.fillStyle = ink(0.92); bar(63, 32, 44, 7.5, 2); g.fillStyle = ink(0.55); bar(63, 46, 62, 4); bar(63, 55, 50, 4); bar(63, 64, 57, 4); g.fillStyle = ink(0.8); bar(63, 79, 34, 5, 1.5);
      g.lineWidth = 0.5; g.strokeStyle = pale(0.9); g.fillStyle = shade(0.35); dot(129, 73, 15); rosette(129, 73, 14.4, 12, 0.13);
    },
    bank(w, h) {
      g.fillStyle = pale(0.08); g.fillRect(0, 0, w, h); g.fillStyle = glow(w / 2, h * 0.42, w * 0.8, [0, pale(0.34)], [1, pale(0)]); g.fillRect(0, 0, w, h);
      g.save(); g.beginPath(); g.rect(5, 5, w - 10, h - 10); g.rect(15, 15, w - 30, h - 30); g.clip("evenodd"); g.fillStyle = shade(0.6); g.fillRect(0, 0, w, h); g.lineWidth = 0.5; g.strokeStyle = pale(0.85); for (let k = 0; k < 4; k++) { waves(0, w, 6 + k * 2.6, 1, 1, 3.2, 2.1); waves(0, w, h - 14 + k * 2.6, 1, 1, 3.2, 2.1); } g.translate(w / 2, h / 2); g.rotate(Math.PI / 2); for (let k = 0; k < 4; k++) { waves(-h / 2, h / 2, w / 2 - 14 + k * 2.6, 1, 1, 3.2, 2.1); waves(-h / 2, h / 2, -w / 2 + 6 + k * 2.6, 1, 1, 3.2, 2.1); } g.restore();
      g.lineWidth = 0.8; g.strokeStyle = ink(0.7); g.strokeRect(5, 5, w - 10, h - 10); g.strokeRect(15, 15, w - 30, h - 30); g.lineWidth = 0.4; g.strokeStyle = shade(0.5); rosette(w / 2, 66, 30, 16, 0.12);
      g.fillStyle = ink(); say("인증서", w / 2 + 1, 42, 20, 800, "center", 0.06); g.fillStyle = ink(0.5); for (const [y, l] of [[53, 58], [61, 66], [69, 62], [77, 44]]) bar((w - l) / 2, y, l, 2.6);
      const [x, y] = SEAL; g.fillStyle = shade(1); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 2, y + 6); g.lineTo(x + s * 13, y + 9); g.lineTo(x + s * 14, y + 25); g.lineTo(x + s * 9, y + 21); g.lineTo(x + s * 4, y + 26); g.fill(); }
      g.fillStyle = shade(0.45); seal(g, SEAL, 16.5); g.fill(); g.strokeStyle = ink(0.45); g.lineWidth = 0.7; ring(x, y, 12.4); g.fillStyle = ink(0.88); icon("bank", x - 7.5, y - 7.8, 15);
    },
    sms(w, h) {
      // 봉투의 뒷면. 양옆 날개 위로 아래 날개, 그 위로 뚜껑이 접힌다. 종이라 비치지 않게 바탕을 먼저 칠하고 빛을 얹는다.
      const flap = (light, blur, drop, ...p) => { const path = () => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); }; g.save(); g.shadowColor = "rgb(0 0 255 / 0.85)"; g.shadowBlur = blur; g.shadowOffsetY = drop; g.fillStyle = "#000"; path(); g.restore(); g.fillStyle = light; path(); };
      flap(fade(0, 0, w * 0.52, 0, [0, pale(0.2)], [1, shade(0.3)]), 0, 0, [-2, -2], [w * 0.54, h * 0.56], [-2, h + 2]); flap(fade(w, 0, w * 0.48, 0, [0, pale(0.12)], [1, shade(0.34)]), 0, 0, [w + 2, -2], [w * 0.46, h * 0.56], [w + 2, h + 2]);
      flap(fade(0, h * 0.46, 0, h, [0, pale(0.3)], [1, pale(0.06)]), 14, -4, [-2, h + 2], [w * 0.455, h * 0.52], [w * 0.5, h * 0.49], [w * 0.545, h * 0.52], [w + 2, h + 2]);
      flap(fade(0, 0, 0, h * 0.64, [0, pale(0.42)], [1, pale(0.1)]), 22, 9, [-2, -2], [w * 0.45, h * 0.6], [w * 0.5, h * 0.64], [w * 0.55, h * 0.6], [w + 2, -2]);
      g.fillStyle = ink(0.9); say("문자", 11, h - 11, 15, 800);
    },
    contacts(w, h) {
      g.fillStyle = pale(0.08); g.fillRect(0, 0, w, h); g.fillStyle = fade(0, 0, w, h, [0, pale(0.26)], [1, shade(0.1)]); g.fillRect(0, 0, w, h); g.fillStyle = ink(0.92); g.fillRect(0, 0, 7, h); face(18, 18, 40, 50); g.fillStyle = ink(); say("연락처", 68, 35, 18, 800); g.fillStyle = ink(0.5); for (const [y, l] of [[46, 62], [55, 50], [64, 56]]) bar(68, y, l, 3.6); g.fillStyle = shade(0.6); bar(18, 80, w - 32, 1.2);
    },
  };
  each(g, cell, art);
}
// 앞면의 요철과 금박. 빨강은 높이, 초록은 금박, 파랑은 인화지처럼 매끈한 곳이다. studio.js가 이것으로 빛을 꺾는다.
export function drawRelief(g, cell, font) {
  const { say, ring, icon } = tools(g, font), up = (a) => `rgb(255 0 0 / ${a})`;
  each(g, cell, {
    transit(w) { g.lineJoin = "round"; for (const [, , wide, pts] of ROUTES) { g.lineWidth = wide - 1.4; g.strokeStyle = up(0.5); route(g, pts); } g.fillStyle = up(0.7); say("교통카드", 11, 25, 19, 800, "left", -0.045); void w; },
    idcard() { g.fillStyle = "rgb(0 255 0 / 0.55)"; g.beginPath(); g.arc(129, 73, 14.6, 0, 7); g.fill(); g.strokeStyle = up(0.5); g.lineWidth = 0.7; for (let a = 0; a < 6.28; a += 0.262) { g.beginPath(); g.moveTo(129 + 4 * Math.cos(a), 73 + 4 * Math.sin(a)); g.lineTo(129 + 13.6 * Math.cos(a), 73 + 13.6 * Math.sin(a)); g.stroke(); } },
    bank() { g.fillStyle = "rgb(120 255 0)"; seal(g, SEAL, 16.5); g.fill(); g.strokeStyle = "rgb(255 255 0)"; g.lineWidth = 1.5; ring(...SEAL, 12.4); g.fillStyle = "rgb(255 255 0)"; icon("bank", SEAL[0] - 7.5, SEAL[1] - 7.8, 15); },
  });
}
