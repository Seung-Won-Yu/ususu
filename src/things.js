// 폰 밖으로 나온 것은 앱 단추가 아니라 물건이다. 말풍선, 인화한 사진, 카드, 신분증, 증서의 크기와 앞면 그림을 정한다.
// 크기의 단위는 새 폰에 꽂히는 조각의 한 변(t)이다. d는 두께, r은 모서리, b는 모깎기다.
import { SHAPE } from "./glyphs.js";
const card = { w: 1.56, h: 0.98, d: 0.13, r: 0.12, b: 0.03 }, print = { w: 1.12, h: 1.34, d: 0.1, r: 0.05, b: 0.025 };
export const THING = {
  contacts: card, photos: print, sms: { w: 1.5, h: 1, d: 0.12, r: 0.07, b: 0.03 },
  talk: { w: 2.16, h: 1.16, d: 0.3, r: 0.34, b: 0.1, tail: true }, talkpics: print,
  transit: card, idcard: card, bank: { w: 1.14, h: 1.42, d: 0.1, r: 0.05, b: 0.025 },
};
// 말풍선에 적는 말. 부모님이 실제로 보낸 말을 적으면 그 말이 떨어진다(app.js의 보내기 창).
export const SAY = { line: "밥은 먹었니?", under: "따뜻하게 입고 다녀" }, SAID = { ...SAY };
export const speak = (line) => Object.assign(SAY, line ? { line, under: "" } : SAID);
// 앞면은 색 대신 네 가지 농도로 그린다. 빨강은 먹, 초록은 밝은 곳, 파랑은 그늘이다. 바탕색은 studio.js가 정한다.
const INK = "#f00", PALE = "#0f0", SHADE = "#00f";
export function drawThings(g, cell, font) {
  const fill = (c, a = 1) => { g.fillStyle = c; g.globalAlpha = a; }, bar = (x, y, w, h, r = h / 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const say = (text, x, y, size, weight = 700, align = "left") => { g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.letterSpacing = `${-size * 0.03}px`; g.fillText(text, x, y); };
  const icon = (id, x, y, size) => { g.save(); g.translate(x, y); g.scale(size / 24, size / 24); g.fill(new Path2D(SHAPE[id]), "evenodd"); g.restore(); };
  const photo = (w, h, name) => { // 언덕에 나란히 선 두 사람
    g.save(); g.beginPath(); g.rect(9, 9, w - 18, h - 38); g.clip(); fill(PALE, 0.9); g.fillRect(0, 0, w, h); fill(SHADE, 0.55); g.beginPath(); g.arc(w * 0.72, h * 0.27, 13, 0, 7); g.fill();
    fill(SHADE, 0.75); g.beginPath(); g.moveTo(0, h * 0.62); g.quadraticCurveTo(w * 0.3, h * 0.36, w * 0.62, h * 0.6); g.quadraticCurveTo(w * 0.85, h * 0.48, w, h * 0.56); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    fill(INK, 0.92); g.beginPath(); g.moveTo(0, h * 0.72); g.quadraticCurveTo(w * 0.5, h * 0.58, w, h * 0.74); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    for (const [x, y, s] of [[w * 0.4, h * 0.655, 1], [w * 0.56, h * 0.66, 0.78]]) { g.beginPath(); g.arc(x, y - 29 * s, 6.2 * s, 0, 7); g.fill(); bar(x - 7.5 * s, y - 21 * s, 15 * s, 30 * s, 6 * s); } g.restore(); fill(INK); say(name, w / 2, h - 10, 15, 700, "center"); };
  const art = {
    talk(w, h) { fill(INK); if (SAY.under) { say(SAY.line, 23, h * 0.46, 32); say(SAY.under, 23, h * 0.76, 22, 600); return; } let size = 38; g.font = `700 ${size}px ${font}`; g.letterSpacing = `${-size * 0.03}px`; size = Math.min(38, (size * (w - 44)) / g.measureText(SAY.line).width); say(SAY.line, w / 2, h * 0.5 + size * 0.36, size, 700, "center"); },
    talkpics: (w, h) => photo(w, h, "카톡 사진"), photos: (w, h) => photo(w, h, "사진"),
    transit(w, h) { fill(INK); say("교통카드", 13, 27, 20); fill(INK, 0.85); say("잔액", 13, h - 13, 14, 600); fill(INK); icon("transit", w - 62, h - 60, 50); g.lineWidth = 3.4; g.lineCap = "round"; g.strokeStyle = INK; for (const r of [6, 12, 18]) { g.beginPath(); g.arc(w - 34, 20, r, -0.75, 0.75); g.stroke(); } },
    idcard(w, h) { fill(PALE, 0.95); bar(12, 14, 50, h - 28, 5); g.save(); g.beginPath(); g.roundRect(12, 14, 50, h - 28, 5); g.clip(); fill(INK, 0.92); g.beginPath(); g.arc(37, h * 0.45, 12.5, 0, 7); g.fill(); bar(17, h * 0.63, 40, 60, 17); g.restore(); fill(INK); say("신분증", 74, 32, 20); fill(INK, 0.42); for (const [y, l] of [[45, 62], [57, 50], [69, 56]]) bar(74, y, l, 5); },
    bank(w, h) { g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 0.8; g.strokeRect(12, 12, w - 24, h - 24); fill(INK); say("인증서", w / 2, 44, 23, 800, "center"); fill(INK, 0.42); for (const [y, l] of [[60, 66], [71, 74], [82, 58]]) bar((w - l) / 2, y, l, 4); g.globalAlpha = 1; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, 109, 15, 0, 7); g.stroke(); fill(INK); icon("bank", w / 2 - 9.5, 99, 19); },
    sms(w, h) { fill(SHADE, 0.35); g.beginPath(); g.moveTo(4, 6); g.lineTo(w / 2, h * 0.6); g.lineTo(w - 4, 6); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6; g.lineJoin = "round"; g.beginPath(); g.moveTo(6, 8); g.lineTo(w / 2, h * 0.58); g.lineTo(w - 6, 8); g.stroke(); fill(INK); say("문자", 13, h - 13, 18); },
    contacts(w, h) { fill(INK); icon("contacts", 12, 16, 44); say("연락처", 68, 34, 20); fill(INK, 0.42); for (const [y, l] of [[48, 66], [61, 52]]) bar(68, y, l, 5); },
  };
  Object.keys(THING).forEach((id, i) => { const { w, h } = THING[id]; g.save(); g.translate((i % 4) * cell, (i >> 2) * cell); g.beginPath(); g.rect(0, 0, cell, cell); g.clip(); g.scale(cell / (w * 100), cell / (h * 100)); art[id](w * 100, h * 100); g.restore(); });
}
