import data from "./data.js";
import { Stage } from "./scene.js";
import { Studio } from "./studio.js";
import * as V from "./view.js";
import { alarms, askLine, calendar, findPhones, isDay, memo, needsBackup, plain, sentence, settledDone, stale, to } from "./rules.js";
import { fromPicker, phonePicker, sender } from "./sheet.js";
import { NOTICE } from "./notice.js";
import { speak } from "./things.js";
const $ = (s, el = document) => el.querySelector(s), all = (s) => [...document.querySelectorAll(s)], rel = document.body.dataset.rel, own = document.body.dataset.phone;
const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// 챙긴 것과 날짜는 이 브라우저에만 남긴다. 저장이 막혀 있어도 화면은 그대로 쓸 수 있다.
const box = { get(k, or) { try { return JSON.parse(localStorage.getItem(`ususu.${k}`)) ?? or; } catch { return or; } }, set(k, v) { try { localStorage.setItem(`ususu.${k}`, JSON.stringify(v)); } catch { /* 저장하지 못하면 이번에만 기억한다 */ } } };

// 입체 장면은 뒤에 깔고, SVG는 누르는 자리와 읽어 줄 글로 남긴다. WebGL2를 못 쓰면 SVG 그림이 그대로 보인다.
function open3d(hero) {
  const canvas = document.createElement("canvas"); canvas.className = "studio"; canvas.setAttribute("aria-hidden", "true"); hero.prepend(canvas);
  try { const s = new Studio(canvas); if (s.ok) return s; if (s.why) console.error(s.why); } catch (e) { console.error(e); } canvas.remove(); return null;
}

function tool() {
  const hero = $("[data-hero]"); if (!hero) return;
  const asked = new URLSearchParams(location.search), svg = $("svg.scene", hero), studio = open3d(hero), stage = new Stage(svg, { calm, studio });
  // 지난번에 고른 폰으로 연다. 주소에 폰이 적혀 있으면 그것이 먼저다.
  // AI가 적혀 있으면 그 AI가 권한 폰으로 연다. 처음 온 사람에게는 data.ai의 답을 보여 준다.
  const mine = document.body.dataset.pick, wish = asked.get("ai"), told = wish && V.pickOf(data, wish)?.phone.id, want = own || told || (asked.get("to") ?? box.get("to"));
  let S = V.state(data, asked.get("from") ?? box.get("from"), want, [], mine || (told && wish) || box.get("ai") || (want ? "" : data.ai)), day = box.get("day", ""), backed = "", noted = "", missing = S.miss && asked.has("to"), lost = S.miss && !missing && !!box.get("to"); if (!isDay(day)) day = "";
  const key = (k = "done") => `${k}.${S.from.id}.${S.phone.id}`, hrefFrom = (p, from) => `${V.hrefOf(rel, p)}${p.page ? "?" : "&"}from=${from}`, link = () => new URL(hrefFrom(S.phone, S.from.id), location.href).href;
  // AI 줄에서 지금 보고 있는 답을 표시한다. 좁은 화면에서는 그 칸이 보이게 줄을 민다.
  const tabs = () => { for (const a of all("[data-ai]")) { const on = S.pick?.ai.id === a.dataset.ai; a.toggleAttribute("aria-current", on); if (on) { a.setAttribute("aria-current", "true"); const row = a.closest("ul"), li = a.parentElement; if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: li.offsetLeft - (row.clientWidth - li.offsetWidth) / 2, behavior: calm || !S.moved ? "auto" : "smooth" }); } a.href = `${rel}ai/${a.dataset.ai}/?from=${S.from.id}`; } };
  const words = () => {
    tabs();
    $("[data-pick=from]").textContent = S.from.ko; $("[data-pick=to]").textContent = S.phone.ko;
    $("[data-ro]").textContent = to(S.phone.ko).slice(S.phone.ko.length); $("[data-full]").textContent = askLine(S.from, S.phone);
    $("[data-h1]").innerHTML = V.h1(S); $("[data-lead]").innerHTML = V.leadHtml(S); $("[data-source]").innerHTML = V.sourceHtml(S, today); for (const a of all("[data-twin]")) a.href = `${rel}pour/?from=${S.from.id}&to=${S.phone.id}`;
  };
  // 백업이 새 폰을 받기 전에 지워지면 체크해 두었어도 챙긴 것으로 치지 않는다.
  // 적어 둔 백업 날짜는 체크를 껐다 켜도 저절로 늦춰지지 않는다. 늦춰지면 이미 지워진 백업을 믿게 된다.
  const settle = () => { S.backed = noted; backed = S.marks.includes("talk") && needsBackup(S.items) ? noted : ""; S.done = settledDone(S.items, S.marks, day, backed); };
  const slots = () => { for (const li of all("[data-slot]")) { const i = S.items.find((x) => x.id === li.dataset.slot); li.className = i.s === "stay" || S.done.includes(i.id) ? "is-in" : i.s === "never" ? "is-no" : ""; } $("[data-mini]").textContent = S.phone.ko; $(".mini").classList.toggle("is-flip", !!S.phone.flip); };
  const bar = () => { const tasks = V.todo(S.items), left = tasks.filter((i) => !S.done.includes(i.id)).length; $("[data-bar]").innerHTML = `<span aria-hidden="true">${tasks.map((i) => `<i${S.done.includes(i.id) ? ' class="is-in"' : ""}></i>`).join("")}</span><b>${left ? `${left}가지 남음` : "모두 챙겼습니다"}</b>`; };
  const list = () => { slots(); bar(); $("[data-list]").innerHTML = V.listHtml(S, today); $("[data-day]").innerHTML = V.dayHtml(S, day, today, backed); };
  const rest = () => { const proof = $("[data-proof]"), other = $("[data-others]"); if (proof) proof.innerHTML = V.proofHtml(S); if (other) other.innerHTML = V.others(S, rel); };
  function go(from, phone, { play = true, note = true, ai = S.pick?.ai.id } = {}) {
    S = V.state(data, from, phone, [], ai); S.moved = note; const kept = box.get(key(), []); S.marks = Array.isArray(kept) ? kept.filter((id) => S.items.some((i) => i.id === id && i.save)) : []; noted = box.get(key("backed"), ""); if (!isDay(noted) || noted > today) noted = ""; settle(); S.rel = rel; box.set("from", S.from.id); if (note || own) { box.set("to", S.phone.id); box.set("ai", S.pick?.ai.id ?? ""); }
    const ask = $("[data-ask]"); if (ask) ask.textContent = V.question(S.from);
    words(); list(); rest(); stage.rest(); stage.load(S, { still: !play });
    if (note && !own) history.replaceState(null, "", `${location.pathname}?${S.pick ? `ai=${S.pick.ai.id}&from=${S.from.id}` : `from=${S.from.id}&to=${S.phone.id}`}`);
    else if (note) history.replaceState(null, "", `${location.pathname}?from=${S.from.id}`);
  }
  go(S.from.id, S.phone.id, { note: false });

  const kept = $("[data-kept]"), notice = (html) => { kept.className = html ? "kept is-said" : "kept"; kept.innerHTML = html; };
  if (missing) notice(NOTICE.missing(S.phone));
  addEventListener("offline", () => notice(NOTICE.offline())); addEventListener("online", () => notice(""));

  // 다시 온 사람에게는 남은 날짜나, 그사이 바뀐 답을 맨 위에서 먼저 말한다(자리는 boot.js가 미리 비워 둔다).
  const seen = box.get("seen", null), week = data.weeks[0], was = seen?.on === today ? seen.was : seen?.week;
  if (seen && document.documentElement.classList.contains("was")) $("[data-back]").innerHTML = V.backHtml(S, { was, day, today, rel, lost });
  box.set("seen", { week, was: was ?? week, on: today });

  // 고르는 창. 폰마다 쪽이 있으면 그 쪽으로 가고, 첫 화면에서는 그 자리에서 다시 쏟는다.
  const swap = (id) => { notice(""); const p = V.ANY.find((x) => x.id === id) ?? data.phones.find((x) => x.id === id); if (own) location.href = hrefFrom(p, S.from.id); else top(() => go(S.from.id, id)); };
  const top = (then) => { scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); then(); };
  const openTo = phonePicker(data, swap), openFrom = fromPicker((id) => top(() => go(id, S.phone.id)));
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-open]"); if (b) b.dataset.open === "from" ? openFrom(S.from.id) : openTo(S.phone.id, S.from.id); });
  // 첫 화면에서는 다른 폰을 눌러도 쪽을 옮기지 않고 그 자리에서 다시 쏟는다.
  document.addEventListener("click", (e) => { const a = e.target.closest?.("[data-to]"); if (!a || own || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); swap(a.dataset.to); $("[data-open=to]").focus({ preventScroll: true }); });
  // AI를 누르면 그 AI가 권한 폰으로 그 자리에서 다시 쏟는다. AI마다 쪽이 있어, 그 쪽에서는 옆 AI의 쪽으로 간다.
  document.addEventListener("click", (e) => { const a = e.target.closest?.("[data-ai]"); if (!a || own || e.metaKey || e.ctrlKey || e.shiftKey) return; const p = V.pickOf(data, a.dataset.ai); if (!p) return; e.preventDefault(); notice(""); go(S.from.id, p.phone.id, { ai: a.dataset.ai }); });
  document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-from]"); if (!b) return; top(() => go(b.dataset.from, S.phone.id)); $("[data-open=from]").focus({ preventScroll: true }); });
  const count = () => { const tasks = V.todo(S.items); $("[data-left]").textContent = V.leftText(tasks.length, tasks.filter((i) => !S.done.includes(i.id)).length); slots(); bar(); };
  const note = (d) => { noted = d; box.set(key("backed"), noted); };
  $("[data-list]").addEventListener("change", (e) => {
    if (e.target.name === "backed") {
      const d = e.target.value; if (!isDay(d) || d > today) { e.target.value = noted; return; }
      const was = S.done.includes("talk"); note(d); settle(); const ok = S.done.includes("talk"); $("[data-day]").innerHTML = V.dayHtml(S, day, today, backed);
      e.target.closest(".item").classList.toggle("is-done", ok); count(); if (ok !== was) stage.keep("talk", ok); return;
    }
    const id = e.target.value, on = e.target.checked; S.marks = on ? [...new Set([...S.marks, id])] : S.marks.filter((x) => x !== id); box.set(key(), S.marks);
    if (id === "talk" && needsBackup(S.items)) { if (on && !noted) note(today); const row = $(".backed", e.target.closest(".item")); row.hidden = !on; $("input", row).value = noted; }
    settle(); if (id === "talk") $("[data-day]").innerHTML = V.dayHtml(S, day, today, backed); const ok = S.done.includes(id);
    e.target.closest(".item").classList.toggle("is-done", ok); count(); stage.keep(id, ok);
  });

  // 새 폰 받는 날
  const date = $(".when input"); date.value = day; const when = () => { day = isDay(date.value) ? date.value : ""; box.set("day", day); const was = S.done.includes("talk"); settle(); list(); if (S.done.includes("talk") !== was) stage.keep("talk", !was); }; date.addEventListener("change", when);
  const said = $("[data-said]"), tell = (t) => { said.textContent = ""; requestAnimationFrame(() => (said.textContent = t)); };
  // 떨어지는 말풍선에 넣을 말. 장면과 보내는 그림에 함께 들어간다.
  const say = (line) => { speak(line); box.set("say", line); stage.say(); }, line = box.get("say", ""); if (typeof line === "string" && line) { speak(line.slice(0, 14)); stage.say(); }
  const send = sender({ state: () => S, message: () => box.get("say", ""), onSay: say, link, title: (S) => sentence(S.from, S.phone, S.items), memo: () => memo(S.from, S.phone, S.items, { day, backed, done: S.done, link: link() }), tiles: new URL(`${rel}assets/pictures/tiles.webp`, location.href).href });
  for (const b of all("[data-send]")) b.addEventListener("click", send);
  $("[data-cal]").addEventListener("click", () => {
    if (!day) { date.focus(); date.showPicker?.(); tell("새 폰 받는 날을 먼저 고르세요."); return; }
    const on = alarms(S.items, { day, backed }).map((x) => (x.id === "eve" ? "전날 밤" : "카톡 백업이 지워지기 전날")), late = day > today && !on.includes("전날 밤") ? "지금이 전날 밤이니 알림을 기다리지 말고 챙기세요." : ""; if (!on.length) { tell(late || "넣을 알림이 없습니다. 고른 날짜가 이미 지났습니다."); return; }
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([calendar(S.from, S.phone, S.items, { day, backed, link: link() })], { type: "text/calendar;charset=utf-8" })); a.href = url; a.download = "우수수-폰-바꾸기.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4e3);
    tell(`캘린더 파일을 내려받았습니다. 열면 ${on.join("과 ")}에 알림이 들어갑니다.${late ? ` ${late}` : ""}`);
  });

  // 다시 쏟기. 손에 든 휴대폰이면 기울여서 쏟는다.
  const again = $("[data-again]"), tip = $("[data-tip]"), hand = matchMedia("(pointer: coarse)").matches && "DeviceOrientationEvent" in window && !calm; let off = null;
  if (hand) again.textContent = "기울여 쏟기";
  const lean = (e) => { if (e.gamma == null) return; const turn = screen.orientation?.angle ?? 0; stage.felt = true; stage.tilt(turn === 90 ? e.beta : turn === 270 ? -e.beta : e.gamma); };
  const stop = () => { removeEventListener("deviceorientation", lean); clearTimeout(off); tip.textContent = ""; stage.rest(); };
  again.addEventListener("click", async () => {
    if (!hand) { stage.load(S, { hold: 0.1 }); return; }
    stop(); let ok = true; try { if (DeviceOrientationEvent.requestPermission) ok = (await DeviceOrientationEvent.requestPermission()) === "granted"; } catch { ok = false; }
    if (!ok) { stage.load(S, { hold: 0.1 }); return; }
    stage.felt = false; stage.hand(); tip.textContent = "휴대폰을 오른쪽으로 기울이세요"; addEventListener("deviceorientation", lean);
    off = setTimeout(() => { if (!stage.felt) { stop(); stage.load(S, { hold: 0 }); } else off = setTimeout(stop, 25e3); }, 1200);
  });
  stage.onLand = () => { if (stage.sense) navigator.vibrate?.(14); };
  stage.onDone = () => { tip.textContent = ""; };
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => location.reload());
}

// 받은 AI 답에서 폰 이름을 찾는다. 글은 이 브라우저 밖으로 나가지 않는다.
function paste() {
  const area = $("[data-paste]"); if (!area) return; const out = $("[data-found]"); let wait;
  const look = () => {
    const text = area.value.trim(); if (!text) { out.innerHTML = ""; return; }
    const from = V.FROMS.find((f) => f.id === box.get("from")) ?? V.FROMS[0], found = findPhones(text, data.phones);
    out.innerHTML = found.length ? `<p><b>폰 ${found.length}종을 찾았습니다.</b> ${from.ko}에서 바꿀 때입니다. ${V.baseNote(from)}</p>${V.rowsHtml(found.map((p) => ({ p })), null, from, rel)}` : `<p class="empty">${NOTICE.unread()}</p>`;
  };
  area.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(look, 250); });
  $("[data-askcopy]").addEventListener("click", async () => { const told = $("[data-asked]"), text = $("[data-ask]"); told.textContent = ""; try { await navigator.clipboard.writeText(text.textContent); told.textContent = "복사했습니다. 쓰시는 AI에 붙여 넣으세요."; } catch { getSelection().selectAllChildren(text); told.textContent = "자동으로 복사하지 못했습니다. 위 글을 직접 복사하세요."; } });
  // 처음에는 예시 답과 그 결과를 함께 보여 준다. 무엇을 하는 자리인지 설명을 읽지 않아도 안다.
  const sample = $("[data-sample]"), text = sample.dataset.sample, hint = () => { const on = area.value === text; $("[data-hint]").textContent = on ? "예시로 넣어 둔 답입니다." : ""; sample.textContent = on ? "지우고 받은 답 넣기" : "예시 보기"; };
  sample.addEventListener("click", () => { const on = area.value === text; area.value = on ? "" : text; look(); hint(); if (on) area.focus(); });
  area.addEventListener("input", hint); area.value = text; look(); hint();
}
// 폰 찾기 쪽. 이름을 적으면 맞는 폰만 남기고, 없으면 무엇을 할 수 있는지 말한다.
function finder() {
  const field = $("[data-find]"); if (!field) return; const items = all("[data-name]"), none = $("[data-none]");
  const look = () => { const word = plain(field.value); let n = 0; for (const li of items) { li.hidden = !plain(li.dataset.name).includes(word); n += !li.hidden; } for (const s of all("[data-kind]")) s.hidden = ![...s.querySelectorAll("[data-name]")].some((li) => !li.hidden); none.hidden = n > 0; if (!n) $("p", none).innerHTML = NOTICE.none(field.value, data); };
  field.addEventListener("input", look); if (field.value) look();
}
// 숫자가 묵었으면 쪽마다 측정한 주 옆에 적는다.
// 주별 표가 화면보다 넓으면 가장 새 주부터 보인다.
for (const e of all("[data-slide]")) e.scrollLeft = e.scrollWidth;
if (stale(data.weeks, today)) for (const e of all("[data-stale]")) e.textContent = V.OLD;
document.documentElement.dataset.on = ""; const wait = $("[data-wait]"); if (wait) { wait.className = "kept"; wait.textContent = ""; delete wait.dataset.wait; }
tool(); paste(); finder();
// 두 화면 맞대기는 그 쪽에서만 받는다.
const over = $("[data-above]"), under = $("[data-below]"), kit = { rel, box, calm };
const halt = (e) => { console.error(e); const q = new URLSearchParams(location.search), S = V.state(data, q.get("from"), q.get("to")), line = $("[data-kept]"); $("[data-sync]")?.remove(); $("[data-cue]")?.remove(); line.className = "kept is-said"; line.innerHTML = NOTICE.broken(`${V.hrefOf(rel, S.phone)}${S.phone.page ? "?" : "&"}from=${S.from.id}#list`); };
if (over) import("./above.js").then((m) => m.openAbove(over, kit)).catch(halt); if (under) import("./below.js").then((m) => m.openBelow(under, kit)).catch(halt);
