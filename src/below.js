// 두 화면 맞대기의 아래 휴대폰. 위 화면에서 떨어진 것 가운데 따라오는 것만 받는다. 자리는 twin.js가 정한다.
import data from "./data.js";
import { Studio } from "./studio.js";
import * as V from "./view.js";
import { drops } from "./scene.js";
import { LAST, align, beat, below, count, cross } from "./twin.js";
import { device, talkOn } from "./device.js";
import { speak } from "./things.js";
import { TALK } from "./rules.js";
import { NOTICE } from "./notice.js";

// 때를 맞춘 값은 이 창에서만 쓴다. 잘못 눌러도 다음에 열 때까지 남지 않는다.
const skew = { get() { try { return Number(sessionStorage.getItem("ususu.off")) || 0; } catch { return 0; } }, set(v) { try { sessionStorage.setItem("ususu.off", v); } catch { /* 이번 화면에서만 맞춘다 */ } } };

export async function openBelow(root, { rel, box, calm }) {
  const $ = (s) => root.querySelector(s), asked = new URLSearchParams(location.search), S = V.state(data, asked.get("from") ?? box.get("from"), asked.get("to") ?? box.get("to")), kept = S.items.map((i) => i.s === "stay");
  const slots = S.items.map((i) => $(`[data-cell="${i.id}"]`)), cue = $("[data-cue]"), num = $("[data-count]"), line = box.get("say", ""); if (typeof line === "string" && line) speak(line.slice(0, 14));
  const canvas = document.createElement("canvas"); canvas.className = "studio"; canvas.setAttribute("aria-hidden", "true"); root.append(canvas);
  let studio = null, flat = null, quiet = false; try { const s = new Studio(canvas, { alpha: true }); if (s.ok) studio = s; } catch (e) { console.error(e); }
  const flatten = () => { studio = null; quiet = false; canvas.remove(); flat = drops(root, S.items, (n) => kept[n]); }; if (!studio) flatten();
  canvas.addEventListener("webglcontextlost", () => { flatten(); if (calm) draw(LAST + 2); });
  let w = 80, mid = 2, seats = [], off = skew.get(), was = 0, met = false, begun = false; const hits = new Set();
  const size = () => { const r = root.getBoundingClientRect(); w = slots[0].getBoundingClientRect().width; mid = r.width / w / 2; seats = slots.map((el) => { const q = el.getBoundingClientRect(); return { x: (q.left - r.left + q.width / 2) / w, y: (q.top - r.top + q.width / 2) / w }; }); studio?.tray(w, r.width, r.height); };
  // 다 떨어지면 이 폰에 무엇이 안 왔는지 말하고, 챙길 것으로 넘어가는 단추를 남긴다.
  const done = () => {
    if (met) return; met = true; root.classList.add("is-met"); const [title, body] = V.landed(S.from, S.phone, S.items);
    $("h1").textContent = title; $("[data-tell]").textContent = body; cue.hidden = true; $("[data-next]").hidden = false; size();
  };
  $("[data-next]").href = `${V.hrefOf(rel, S.phone)}${S.phone.page ? "?" : "&"}from=${S.from.id}#list`;
  // QR로 열었을 때만 그 두 폰을 이 휴대폰에 기억한다.
  const lost = S.miss && asked.has("to"); if (lost) { $("[data-kept]").className = "kept is-said"; $("[data-kept]").innerHTML = NOTICE.missing(S.phone, false); } else if (asked.has("from") && asked.has("to")) { box.set("from", S.from.id); box.set("to", S.phone.id); }
  const mark = (i, on) => slots[i].classList.toggle(kept[i] ? "is-in" : "is-out", on);
  size(); const watch = new ResizeObserver(size); for (const el of [root, $("[data-device]"), $(".sky")]) watch.observe(el);
  const draw = (T) => {
    // 처음 연 폰은 첫 조각이 올 때까지 비어 있다.
    if (!begun && T > cross(0) - 0.3 && T < cross(0) + 0.6) begun = true;
    const list = S.items.map((item, i) => ({ item, i, b: !begun ? null : T > LAST + 3 && T < 9.4 ? (kept[i] ? { x: seats[i].x, y: seats[i].y, a: 0, seat: 1, form: 0, tone: 0, hit: true } : { hit: true, off: true }) : below(i, T, kept[i], seats[i], mid) }));
    for (const { i, b } of list) { const hit = !!b?.hit; if (hit !== hits.has(i)) { hit ? hits.add(i) : hits.delete(i); mark(i, hit); if (hit && T < LAST + 1 && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(kept[i] ? 12 : [8, 30, 22]); } }
    const tiles = list.filter(({ b }) => b && !b.off).map(({ item, b }) => ({ item, ...b }));
    if (studio) studio.drop(tiles); else list.forEach(({ i, b }) => { const el = flat[i]; el.hidden = !b || b.off; if (b && !b.off) el.style.transform = `translate(${(b.x - 0.5) * w}px, ${(b.y - 0.5) * w}px) rotate(${b.a}rad)`; el.style.setProperty("--cube", `${w}px`); });
    const n = count(T); num.textContent = n || ""; if (begun && T > LAST + 1.1 && was <= LAST + 1.1 && was > 1) done(); was = T;
  };
  studio && (studio.again = () => draw(calm ? LAST + 2 : beat(Date.now(), off)));
  if (calm) { begun = true; draw(LAST + 2); done(); draw(LAST + 2); } else {
    const frame = () => { if (!document.hidden) { const T = beat(Date.now(), off), busy = T < LAST + 1.4 || T > 6.9; if (busy || !quiet) draw(T); quiet = !busy; } requestAnimationFrame(frame); };
    draw(9.5); was = 9.5; frame();
  }
  // 시계가 어긋난 기기는 위에서 첫 조각이 떨어질 때 단추를 눌러 맞춘다. 잘못 눌렀으면 다시 누르면 된다.
  const sync = $("[data-sync]"); if (calm) sync.hidden = true;
  sync.addEventListener("click", () => { off = align(Date.now()); skew.set(off); quiet = false; const said = $("[data-synced]"); said.textContent = ""; requestAnimationFrame(() => (said.textContent = "맞췄습니다. 다음 차례부터 그때에 떨어집니다.")); });
  const d = await device(), said = talkOn(d); if (said) $("[data-device]").textContent = said + (V.noTalk(S.items) && d.os >= TALK ? ` 위 결과는 ${V.to(S.phone.ko)} 바꿀 때입니다.` : "");
}
