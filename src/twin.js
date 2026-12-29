// 두 화면 맞대기. 위 화면에서 떨어진 것이 그 아래에 댄 휴대폰으로 들어간다.
// 두 기기는 서로 연결되지 않는다. 시계가 가리키는 같은 순간에 같은 계산을 저마다 해서, 위에서 사라진 조각이 아래에서 이어 나타난다.
// 여기에는 화면을 그리는 코드가 없다. 시각 T(한 바퀴 안에서 흐른 초)를 넣으면 조각이 있을 자리가 나온다.
import { ease } from "./pour.js";
import { THING } from "./things.js";

export const CYCLE = 10; // 열 초마다 한 번 쏟는다
export const DROP = 4.2; // 옛 폰 가운데에서 위 화면 아래 끝까지의 거리. 단위는 조각 한 변이다
const G = 14, TURN = 0.95, PITCH = 1.07, GAP = 0.06; // GAP은 두 화면 사이 테두리를 지나는 시간
const FIRST = 1.1, NEXT = 0.3, UNEVEN = [0, 0.03, -0.02, 0.05, 0, 0.04, -0.03, 0.02], SWAY = [-0.3, 0.35, -0.2, 0.15, -0.35, 0.3, -0.15, 0.25], TILT = [0.16, -0.2, -0.12, 0.08, 0.2, -0.1, 0.14, -0.18];

export const beat = (now = Date.now(), off = 0) => ((((now + off) / 1000) % CYCLE) + CYCLE) % CYCLE;
export const count = (T) => (T >= CYCLE - 3 ? Math.ceil(CYCLE - T) : 0); // 셋, 둘, 하나
export const release = (i) => FIRST + i * NEXT + UNEVEN[i];
const home = (i) => ({ x: ((i % 2 ? 1 : -1) * PITCH) / 2, y: ((i >> 1) - 1.5) * PITCH });
const clamp = (u) => Math.max(0, Math.min(1, u));
const fall = (i) => Math.sqrt((2 * (DROP + home(i).y)) / G); // 거꾸로 든 폰에서 떨어져 위 화면 끝을 지날 때까지 걸리는 시간
export const cross = (i) => release(i) + fall(i); // 조각 i가 위 화면 아래 끝을 지나는 순간
export const LAST = cross(7);

// 옛 폰의 각. 뒤집어 한 개씩 털어 내고, 빈 폰을 다시 세워 채운다.
export const angle = (T) => Math.PI * (T < 6 ? ease(clamp(T / TURN)) : 1 - ease(clamp((T - 6) / 0.8)));
export const jolt = (T) => { let n = 0; for (let i = 0; i < 8; i++) n += Math.exp(-(((T - release(i)) / 0.06) ** 2)); return n * 0.13; };

// 떨어지는 동안 앞뒤로 조금 까딱인다. 코팅한 면에 조명이 스쳐 지나간다.
export const tip = (i, T) => [0.2 * Math.sin((T - release(i)) * 5.2 + i), 0.24 * Math.sin((T - release(i)) * 4.3 + i * 2.1)];

// 위 화면. 옛 폰 가운데가 원점이고 아래가 +y다. off면 화면 아래로 나갔다는 뜻이다.
export function above(i, T, kept) {
  const a = angle(T), c = Math.cos(a), s = Math.sin(a), h = home(i), out = T - release(i);
  if (out < 0 || T > 6) return { x: c * h.x - s * h.y, y: s * h.x + c * h.y + (T > 6 ? 0 : jolt(T)), a, k: T > 6 ? ease(clamp((T - 6.7 - i * 0.05) / 0.35)) : 1, hold: 1, form: 0, off: false };
  const u = clamp(out / fall(i)), way = i % 2 ? 2 * Math.PI : 0;
  const y = -h.y + (G * out * out) / 2;
  return { x: -h.x + SWAY[i] * out, y, a: Math.PI + (way + TILT[i] - Math.PI) * ease(clamp(u / 0.46)), k: 1, hold: 0, air: ease(clamp(out / 0.32)), tip: tip(i, T), form: kept ? 0 : clamp(out / 0.3), tone: kept || out < 0.15 ? 0 : 1, off: y > DROP + 1.6 };
}

// 아래 휴대폰. 왼쪽 위가 원점이고 단위는 조각 한 변이다. 따라오는 것은 제자리(to)에 떨어져 한두 번 튀고, 아닌 것은 화면 끝에 부딪혀 튕겨 나간다.
const V = 9, DIP = 0.95;
export function below(i, T, kept, to, mid) {
  const s = T - cross(i) - GAP, from = mid + (-home(i).x + SWAY[i] * fall(i)) * 1.5; if (s < -0.2) return null;
  if (kept) {
    const g = 26, tf = (Math.sqrt(V * V + 2 * g * to.y) - V) / g, u = clamp(s / tf);
    if (s < tf) return { x: from + (to.x - from) * u, y: V * s + (g * s * s) / 2, a: TILT[i] * (1 - u), seat: 0, form: 0, tone: 0, hit: false };
    let t = s - tf, y = 0; for (const [high, long] of [[0.5, 0.32], [0.1, 0.15]]) { if (t < long) { y = high * 4 * (t / long) * (1 - t / long); break; } t -= long; }
    return { x: to.x, y: to.y - y, a: 0, seat: clamp((s - tf) / 0.45), form: 0, tone: 0, hit: true };
  }
  const o = THING[KIND[i]], deep = Math.max(0.3, DIP - o.h / 2), hit = deep / V, t = s - hit, side = i % 2 ? 1 : -1;
  if (t < 0) return { x: from, y: V * s, a: TILT[i], seat: 0, form: 1, tone: 1, hit: false };
  const y = deep - 7.5 * t + 7 * t * t; return y < -1.2 || t > 0.53 ? { hit: true, off: true } : { x: from + side * 1.7 * t, y, a: TILT[i] + side * 4.6 * t, seat: 0, form: 1, tone: 1, hit: true };
}
const KIND = Object.keys(THING);

// 시계가 어긋난 기기는, 위에서 첫 조각이 떨어지는 순간 아래 화면을 눌러 맞춘다. 사람이 보고 누르는 데 걸리는 0.2초를 뺀다.
export const align = (now) => { const late = beat(now) - cross(0) - 0.2, d = late > CYCLE / 2 ? late - CYCLE : late < -CYCLE / 2 ? late + CYCLE : late; return Math.round(-d * 1000); };
