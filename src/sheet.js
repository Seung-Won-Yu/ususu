// 아래에서 올라오는 창. 휴대폰에서는 엄지가 닿는 화면 아래쪽에, 넓은 화면에서는 가운데에 뜬다.
// 닫는 길은 네 가지다: 닫기 단추, 창 바깥 누르기, Esc, 휴대폰에서 머리 부분을 아래로 끌기.
import { ANY, FROMS, GR, date, esc, num, phoneGroups, range } from "./view.js";
import { follow, noTalk, plain } from "./rules.js";
import { NOTICE } from "./notice.js";
const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg>', FIND = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4.5 4.5"/></svg>';

export function sheet(id, title, body) {
  const box = document.createElement("dialog"); box.className = `sheet is-${id}`; box.setAttribute("aria-labelledby", `sheet-${id}`);
  box.innerHTML = `<div class="sheet-head"><h2 id="sheet-${id}">${title}</h2><button class="close" type="button" aria-label="닫기">${X}</button></div><div class="sheet-body">${body}</div>`;
  document.body.append(box);
  box.querySelector(".close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  drag(box, box.querySelector(".sheet-head"));
  return box;
}
// 손가락을 따라 내려가고, 절반쯤 내리거나 빠르게 튕기면 닫힌다. 덜 내렸으면 제자리로 돌아온다.
function drag(box, head) {
  let from = 0, at = 0, when = 0, on = false;
  head.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" || e.target.closest("button")) return; on = true; from = e.clientY; at = 0; when = e.timeStamp; head.setPointerCapture(e.pointerId); box.classList.add("is-dragged"); });
  head.addEventListener("pointermove", (e) => { if (!on) return; at = Math.max(0, e.clientY - from); box.style.translate = `0 ${at}px`; });
  const end = (e) => { if (!on) return; on = false; box.classList.remove("is-dragged"); box.style.translate = ""; const speed = at / Math.max(1, e.timeStamp - when); if (at > box.offsetHeight * 0.4 || (at > 40 && speed > 0.5)) box.close(); };
  head.addEventListener("pointerup", end); head.addEventListener("pointercancel", end);
}

// 새 폰 고르기. 이름으로 찾고, 없으면 종류만 고르게 한다. AI 답에 없는 폰이라고 막다른 길이 되지 않는다.
export function phonePicker(data, onPick) {
  let box, now, from;
  const dead = (p) => noTalk(follow(from, p)), choice = (p, note) => `<li><button class="choice" type="button" data-id="${p.id}"${p.id === now ? ' aria-current="true"' : ""}><b>${esc(p.ko)}</b><span${dead(p) ? ' class="is-dead"' : ""}>${note}</span></button></li>`;
  const note = (p) => (dead(p) ? "카톡 안 깔림" : p.all ? `답 ${num(p.all)}편` : "요즘 답에는 없음");
  const draw = () => {
    const word = plain(box.querySelector("input").value), groups = phoneGroups(data, now).map((g) => ({ ...g, list: g.list.filter((p) => plain(p.ko).includes(word)) })).filter((g) => g.list.length);
    box.querySelector("[data-list-of]").innerHTML = groups.map((g) => `<h3>${g.ko}</h3><ul>${g.list.map((p) => choice(p, note(p))).join("")}</ul>`).join("");
    box.querySelector("[data-none]").innerHTML = groups.length ? "<h3>여기에 없는 폰이면</h3>" : `<p class="empty">${NOTICE.none(box.querySelector("input").value, data)}</p>`;
    box.querySelector("[data-any]").innerHTML = ANY.map((p) => choice(p, "종류만 고르기")).join("");
  };
  return (current, fromId) => {
    now = current; from = fromId;
    if (!box) {
      box = sheet("to", "어떤 폰으로 바꾸나요?", `<label class="find">${FIND}<span class="sr">폰 이름 찾기</span><input type="search" placeholder="폰 이름 찾기" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label><div class="choices"><div data-list-of aria-live="polite"></div><div data-none></div><ul data-any></ul><p class="source">휴대폰을 추천한 AI 답 ${num(data.answers)}편 가운데 그 폰이 나온 편수입니다. 출처: <a href="${GR}/c/products-electronics-phones" target="_blank" rel="noopener">GenRank.com 휴대폰 분류<span class="sr"> (새 창)</span></a>, ${range(data.weeks)}</p></div>`);
      box.querySelector("input").addEventListener("input", () => { draw(); box.querySelector(".choices").scrollTop = 0; });
      box.addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) { box.close(); onPick(b.dataset.id); } });
    }
    box.querySelector("input").value = ""; draw(); box.showModal();
    // 휴대폰에서는 자판이 목록을 가리지 않게 찾는 칸에 커서를 두지 않는다.
    if (matchMedia("(pointer: fine)").matches) box.querySelector("input").focus(); else box.querySelector(".close").focus({ preventScroll: true });
    box.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "center" });
  };
}

const WHO = { galaxy: "2021년부터 나온 갤럭시는 거의 여기에 듭니다", oldgalaxy: "2018년보다 먼저 나왔거나 오래 업데이트하지 않은 갤럭시", android: "LG, 샤오미, 모토로라 등", iphone: "모든 아이폰" };
export function fromPicker(onPick) {
  let box;
  return (current) => {
    if (!box) { box = sheet("from", "지금 어떤 폰을 쓰시나요?", `<ul class="choices">${FROMS.map((f) => `<li><button class="choice" type="button" data-id="${f.id}"><b>${esc(f.opt ?? f.ko)}</b><span>${WHO[f.id]}</span></button></li>`).join("")}</ul><p class="source">버전은 옛 폰의 설정 → 휴대전화 정보 → 소프트웨어 정보에 있습니다.</p>`); box.addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) { box.close(); onPick(b.dataset.id); } }); }
    for (const b of box.querySelectorAll("[data-id]")) b.dataset.id === current ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current");
    box.showModal();
  };
}

// 가족에게 보내기. 쏟은 결과를 그림 한 장으로 만들고, 떨어지는 말풍선에는 부모님이 실제로 보낸 말을 넣을 수 있다.
// 그림도 적은 말도 보내기 단추를 누르기 전에는 이 브라우저 밖으로 나가지 않는다.
export function sender({ state, message, onSay, memo, title, link, tiles }) {
  let box, blob = null, turn = 0, wait;
  const $ = (s) => box.querySelector(s), tell = (t) => { $("[data-told]").textContent = ""; requestAnimationFrame(() => ($("[data-told]").textContent = t)); };
  const file = () => new File([blob], "우수수.png", { type: "image/png" }), canSend = () => blob && matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file()] });
  const paint = async () => {
    const my = ++turn, S = state(), main = $("[data-shot-send]"); blob = null; main.disabled = true; $("[data-shot]").classList.add("is-busy");
    try {
      const { blobOf, card } = await import("./card.js"), canvas = await card(S, { tiles, address: location.host + location.pathname.replace(/(phones\/.*)?(index\.html)?$/, "") }); if (my !== turn) return;
      canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", `${title(S)}. 가족에게 보낼 그림 미리 보기`); $("[data-shot]").replaceChildren(canvas); if ("flat" in canvas.dataset) for (const el of [$(".line"), $("[data-line-note]")]) el.hidden = true; blob = await blobOf(canvas); if (my !== turn) return;
      main.disabled = false; main.textContent = canSend() ? "그림 보내기" : "그림 내려받기"; $("[data-shot]").classList.remove("is-busy");
    } catch (e) { if (my !== turn) return; console.error(e); $("[data-shot]").replaceChildren(); $("[data-shot]").classList.remove("is-busy"); tell(NOTICE.noshot()); }
  };
  return () => {
    const S = state();
    if (!box) {
      box = sheet("send", "가족에게 보내기", `<div class="shot is-busy" data-shot></div><div class="shot-side"><label class="line">부모님이 카톡으로 자주 하시는 말<input type="text" maxlength="14" placeholder="밥은 먹었니?" autocomplete="off" enterkeyhint="done"></label><p class="doc" data-line-note>적은 말이 바닥에 떨어진 말풍선에 들어갑니다. 보내기 전에는 이 브라우저 밖으로 나가지 않습니다.</p><p class="stack"><button class="button" type="button" data-shot-send disabled>그림 준비 중</button><button class="button is-plain" type="button" data-memo-send>챙길 것을 글로 보내기</button></p><p class="said" data-told role="status"></p><textarea data-memo hidden readonly rows="7" aria-label="가족에게 보낼 글"></textarea></div>`);
      $("input").value = message();
      $("input").addEventListener("input", (e) => { blob = null; turn++; $("[data-shot-send]").disabled = true; clearTimeout(wait); wait = setTimeout(() => { onSay(e.target.value.trim()); paint(); }, 350); });
      $("input").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) e.target.blur(); });
      $("[data-shot-send]").addEventListener("click", async () => {
        if (!blob) return;
        if (canSend()) { try { await navigator.share({ files: [file()], text: `${title(state())}\n${link()}` }); } catch (e) { if (e.name !== "AbortError") tell(NOTICE.noshare()); } return; }
        const a = document.createElement("a"), url = URL.createObjectURL(blob); a.href = url; a.download = "우수수.png"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4e3); tell("그림을 내려받았습니다. 가족 대화방에 올리세요.");
      });
      $("[data-memo-send]").addEventListener("click", async () => {
        const text = memo();
        if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ text }); } catch (e) { if (e.name !== "AbortError") tell(NOTICE.noshare()); } return; }
        try { await navigator.clipboard.writeText(text); tell("복사했습니다. 가족 대화방에 붙여 넣으세요."); } catch { const area = $("[data-memo]"); area.hidden = false; area.value = text; area.focus(); area.select(); tell(NOTICE.nocopy()); }
      });
    }
    // 카톡 대화가 떨어지지 않는 폰이면 말풍선이 새 폰 안에 있어 적은 말이 보이지 않는다.
    const drops = S.items.some((i) => i.id === "talk" && i.s !== "stay" && !S.done.includes("talk")); for (const el of [$(".line"), $("[data-line-note]")]) el.hidden = !drops;
    $("[data-told]").textContent = ""; $("[data-memo]").hidden = true; box.showModal(); $(".close").focus({ preventScroll: true }); paint();
  };
}
