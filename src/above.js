// 두 화면 맞대기의 위 화면. 옛 폰을 뒤집어 화면 아래 끝으로 하나씩 털어 낸다. 자리는 twin.js가 정한다.
import data from "./data.js";
import { Studio } from "./studio.js";
import * as V from "./view.js";
import { fromPicker, phonePicker } from "./sheet.js";
import { drops } from "./scene.js";
import { DROP, LAST, above, angle, beat, count, jolt } from "./twin.js";
import { device, fromOf, osRa } from "./device.js";
import { qrSvg } from "./qr.js";
import { speak } from "./things.js";
import { NOTICE } from "./notice.js";

const STILL = 2.92; // 멈춘 그림으로 쓸 순간

export async function openAbove(root, { rel, box, calm }) {
  const $ = (s) => root.querySelector(s), asked = new URLSearchParams(location.search), hand = matchMedia("(pointer: coarse)").matches;
  let S = V.state(data, asked.get("from") ?? box.get("from"), asked.get("to") ?? box.get("to"));
  const line = box.get("say", ""); if (typeof line === "string" && line) speak(line.slice(0, 14));
  const canvas = document.createElement("canvas"); canvas.className = "studio"; canvas.setAttribute("aria-hidden", "true"); root.prepend(canvas);
  let studio = null, flat = null; try { const s = new Studio(canvas); if (s.ok) studio = s; } catch (e) { console.error(e); }
  // 입체로 못 그리는 기기에서는 같은 자리에 조각 그림만 떨어뜨린다. 그리다가 그래픽 장치를 잃어도 그렇게 바꾼다.
  const flatten = () => { studio = null; canvas.remove(); flat = drops(root, V.ITEMS, () => true); }; if (!studio) flatten();
  canvas.addEventListener("webglcontextlost", () => { flatten(); size(); if (calm) draw(STILL); });
  let p, kept, still = false; // still이면 다음 차례까지 그릴 것이 없다
  const size = () => {
    const { width: W, height: H } = root.getBoundingClientRect(), wide = $("[data-spot]").getBoundingClientRect().left >= $(".say").getBoundingClientRect().right - 1, full = (wide ? H : root.getBoundingClientRect().bottom - $(".say").getBoundingClientRect().bottom) / 7.25, u = Math.max(28, Math.min(full, W / 4.4, 150)), g = u * 0.07, b = u * 0.13, head = u * 0.3, w = u * 2 + g * 3, h = u * 4 + g * 5;
    const spot = $("[data-spot]"), at = spot.getBoundingClientRect(), left = root.getBoundingClientRect().left; spot.style.setProperty("--wide", `${Math.round(u * 3.2)}px`);
    p = { W, H, t: u, u, g, b, head, open: false, floor: H + u * 14, pool: (at.left + at.width / 2 - left) / W, shift: head / 2, drop: 0, old: { x: at.left + at.width / 2 - left, y: H - u * DROP, w, h, g, b, head, full: { w: w + b * 2, h: h + b * 2 + head } }, now: { x: 1e5, y: 0, w: u * 2, h: u * 4, flip: false } };
    p.rest = p.old.y; still = false; if (studio) studio.load(p, S.from, { kind: "galaxy" }, { x: 0, y: 0, W, H });
  };
  const tell = () => {
    kept = S.items.map((i) => i.s === "stay"); for (const el of root.querySelectorAll("[data-pick]")) el.textContent = S[el.dataset.pick === "to" ? "phone" : "from"].ko; $("[data-ro]").textContent = V.to(S.phone.ko).slice(S.phone.ko.length);
    $("[data-why]").innerHTML = V.whyHtml(S); const url = new URL(`${rel}catch/?from=${S.from.id}&to=${S.phone.id}`, location.href).href; $("[data-qr]").innerHTML = qrSvg(url, "새 폰 카메라로 찍는 QR 코드"); $("[data-url]").href = url;
  };
  const go = (from, to) => { S = V.state(data, from, to); tell(); size(); if (calm) draw(STILL); };
  // 직접 고른 것만 기억한다. 이 휴대폰을 보고 대신 고른 것은 골라 둔 부모님 폰을 덮지 않는다.
  const chose = (from, to) => { go(from, to); kept0.className = "kept"; $("[data-me]").textContent = ""; box.set("from", S.from.id); box.set("to", S.phone.id); history.replaceState(null, "", `${location.pathname}?from=${S.from.id}&to=${S.phone.id}`); };
  const openTo = phonePicker(data, (id) => chose(S.from.id, id)), openFrom = fromPicker((id) => chose(id, S.phone.id)), kept0 = $("[data-kept]");
  if (S.miss && asked.has("to")) { kept0.className = "kept is-said"; kept0.innerHTML = NOTICE.missing(S.phone); }
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-open]"); if (b) b.dataset.open === "from" ? openFrom(S.from.id) : openTo(S.phone.id, S.from.id); });
  const num = $("[data-count]"); let shown = null;
  const draw = (T) => {
    p.old.y = p.rest + (T > 6 ? 0 : jolt(T)) * p.u; const tiles = S.items.map((item, i) => ({ item, ...above(i, T, kept[i]) })).filter((b) => !b.off).map((b) => ({ ...b, x: p.old.x + b.x * p.u, y: p.rest + b.y * p.u }));
    if (studio) { studio.stand(); studio.draw({ tiles, angle: angle(T) }); }
    else S.items.forEach((item, i) => { const b = tiles.find((x) => x.item === item); flat[i].hidden = !b; if (b) flat[i].style.transform = `translate(${b.x - p.u / 2}px, ${b.y - p.u / 2}px) rotate(${b.a}rad)`; flat[i].style.setProperty("--cube", `${p.u}px`); flat[i].firstElementChild.classList.toggle("is-white", !(b?.tone > 0.5)); });
    // 떨어지는 동안에는 글이 조각을 가리지 않게 비운다.
    const n = count(T), word = n || (T < LAST ? -1 : 0); if (word !== shown) { shown = word; num.textContent = n || ""; $("[data-spot]").classList.toggle("is-busy", word < 0); }
  };
  if (studio) studio.again = () => { still = false; if (calm) draw(STILL); };
  tell(); size(); new ResizeObserver(() => { size(); if (calm) draw(STILL); }).observe(root);
  // 옛 폰에서 직접 열었고 골라 둔 폰이 없으면, 그 폰의 버전으로 ‘지금 폰’을 대신 골라 준다.
  if (hand && !asked.has("from") && !box.get("from")) device().then((d) => { const id = fromOf(d); if (!id) return; go(id, S.phone.id); $("[data-me]").textContent = d.os ? `이 휴대폰은 ${osRa(d.os)} ‘${S.from.ko}’${V.to(S.from.ko).slice(S.from.ko.length)} 골랐습니다.` : "이 휴대폰은 아이폰이라 ‘아이폰’으로 골랐습니다."; });
  // 움직임을 줄인 기기에는 떨어지는 중간을 멈춘 그림으로 보여 준다.
  if (calm) { $(".lead").textContent = "움직임을 줄인 기기라 떨어지는 장면을 멈춰 두었습니다. 새 폰으로 QR을 찍으면 무엇이 따라오는지 나옵니다."; draw(STILL); num.textContent = ""; $("[data-spot]").classList.remove("is-busy"); return; }
  const frame = () => { if (!document.hidden) { const T = beat(), busy = T < LAST + 0.6 || T > 5.9; if (busy || !still) draw(T); still = !busy; } requestAnimationFrame(frame); }; frame();
}
