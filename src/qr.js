// 다른 휴대폰에서 이어 열 주소를 QR 코드로 그린다. 라이브러리 없이, 주소에 필요한 만큼만 담았다.
// 바이트 모드, 오류 정정 M(15%가 가려져도 읽힌다), 버전 1~9(주소 180자까지).
const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22], BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5], TOTAL = [26, 44, 70, 100, 134, 172, 196, 242, 292];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x & 128 ? (x << 1) ^ 0x11d : x << 1; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

// 리드 솔로몬 오류 정정 부호
function check(data, n) {
  let gen = [1]; for (let i = 0; i < n; i++) { const next = [...gen, 0]; gen.forEach((c, k) => { next[k + 1] ^= mul(c, EXP[i]); }); gen = next; }
  const rest = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const k = rest[i]; if (k) gen.forEach((c, j) => { rest[i + j] ^= mul(c, k); }); }
  return rest.slice(data.length);
}
function words(bytes, v) {
  const n = BLOCKS[v], ecc = ECC[v], room = TOTAL[v] - n * ecc, bits = [0, 1, 0, 0]; for (const b of [bytes.length, ...bytes]) for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
  while (bits.length % 8 || (bits.length < room * 8 && bits.length < (bytes.length + 2) * 8)) bits.push(0);
  const data = Array.from({ length: bits.length / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((a, b) => a * 2 + b, 0)); for (let pad = 0xec; data.length < room; pad ^= 0xec ^ 0x11) data.push(pad);
  // 앞쪽 덩어리가 한 칸씩 짧을 수 있다. 덩어리를 번갈아 놓아, 한곳이 가려져도 나눠서 고친다.
  const short = Math.floor(room / n), long = room % n, parts = []; for (let i = 0, at = 0; i < n; i++) { const size = short + (i >= n - long ? 1 : 0); parts.push(data.slice(at, at + size)); at += size; }
  const codes = parts.map((p) => check(p, ecc)), out = [];
  for (let i = 0; i <= short; i++) for (const p of parts) if (i < p.length) out.push(p[i]);
  for (let i = 0; i < ecc; i++) for (const c of codes) out.push(c[i]);
  return out;
}
const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (((x / 3) | 0) + ((y / 2) | 0)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], v = TOTAL.findIndex((t, i) => t - BLOCKS[i] * ECC[i] >= bytes.length + 2); if (v < 0) throw new Error("주소가 너무 깁니다");
  const size = 21 + v * 4, grid = Array.from({ length: size }, () => Array(size).fill(null)), put = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) grid[y][x] = on ? 1 : 0; };
  for (let i = 0; i < size; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); put(cx + x, cy + y, d !== 2 && d !== 4); }
  const at = ALIGN[v], last = at.length - 1; at.forEach((cx, i) => at.forEach((cy, j) => { if ((!i && !j) || (!i && j === last) || (i === last && !j)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  // 오류 정정 단계와 가림 무늬(형식), 그리고 버전 7부터는 버전 번호를 적는 자리
  const format = (mask) => { let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const b = ((mask << 10) | r) ^ 0x5412, on = (i) => (b >> i) & 1; for (let i = 0; i < 6; i++) put(8, i, on(i)); put(8, 7, on(6)); put(8, 8, on(7)); put(7, 8, on(8)); for (let i = 9; i < 15; i++) put(14 - i, 8, on(i)); for (let i = 0; i < 8; i++) put(size - 1 - i, 8, on(i)); for (let i = 8; i < 15; i++) put(8, size - 15 + i, on(i)); put(8, size - 8, 1); };
  format(0); if (v >= 6) { const n = v + 1; let r = n; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25); const b = (n << 12) | r; for (let i = 0; i < 18; i++) { const a = size - 11 + (i % 3), c = (i / 3) | 0; put(a, c, (b >> i) & 1); put(c, a, (b >> i) & 1); } }
  const free = grid.map((row) => row.map((c) => c === null)), code = words(bytes, v); let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let i = 0; i < size; i++) for (const x of [right, right - 1]) { const y = ((right + 1) & 2) === 0 ? size - 1 - i : i; if (free[y][x]) { grid[y][x] = k < code.length * 8 ? (code[k >> 3] >> (7 - (k & 7))) & 1 : 0; k++; } } }
  // 가림 무늬 여덟 가지를 모두 입혀 보고, 뭉치거나 치우친 곳이 가장 적은 것을 쓴다.
  const flip = (m) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (free[y][x] && !MASK[m](x, y)) grid[y][x] ^= 1; };
  let best = 0, low = Infinity; for (let m = 0; m < 8; m++) { flip(m); format(m); const n = bad(grid, size); if (n < low) { low = n; best = m; } flip(m); }
  flip(best); format(best); return grid;
}
function bad(g, size) {
  let n = 0, dark = 0; const lines = [...g, ...g.map((_, x) => g.map((row) => row[x]))];
  for (const line of lines) { let run = 1; for (let i = 1; i <= size; i++) { if (line[i] === line[i - 1]) run++; else { if (run >= 5) n += run - 2; run = 1; } } const s = line.join(""); for (const p of ["10111010000", "00001011101"]) for (let i = s.indexOf(p); i >= 0; i = s.indexOf(p, i + 1)) n += 40; }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { dark += g[y][x]; if (x && y && g[y][x] === g[y - 1][x] && g[y][x] === g[y][x - 1] && g[y][x] === g[y - 1][x - 1]) n += 3; }
  return n + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
}
// 둘레의 빈 네 칸까지 그림에 넣어야 카메라가 찾는다.
export function qrSvg(text, label) { const g = qr(text), n = g.length + 8; return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path d="${g.flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : ""))).join("")}"/></svg>`; }
