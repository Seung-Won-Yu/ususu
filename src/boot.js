document.documentElement.classList.add("js");
// 다시 온 사람에게 보일 줄의 자리를 먼저 비워, 나중에 글이 들어와도 화면이 밀리지 않게 한다. 폰을 고르는 쪽에만 있다.
try { if (localStorage.getItem("ususu.seen")) document.documentElement.classList.add("was"); } catch { /* 저장이 막혀 있으면 처음 온 것으로 본다 */ }
// 화면을 움직이는 파일을 하나라도 못 받으면 단추가 말없이 멈춘다. 그때는 글과 링크만 남기고 새로 고치라고 알린다.
addEventListener("error", (e) => {
  if (e.target.type !== "module") return;
  document.documentElement.classList.remove("js", "was");
  document.documentElement.dataset.off = "";
  const say = () => { const line = document.querySelector("[data-kept]"); if (line) line.className = "kept is-said", line.innerHTML = '화면을 움직이는 파일을 다 받지 못했습니다. 글과 링크는 그대로 볼 수 있습니다. <a href="">다시 불러오기</a>'; };
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", say) : say();
}, true);
// 연결이 느려 3초가 지나도 움직이지 않으면 기다리는 중이라고 알린다. app.js가 켜지면 지운다.
setTimeout(() => {
  const root = document.documentElement, line = document.querySelector("[data-kept]");
  if (!line || "on" in root.dataset || "off" in root.dataset) return;
  line.className = "kept is-said"; line.dataset.wait = ""; line.textContent = "연결이 느려 화면을 움직이는 파일을 아직 받는 중입니다. 글과 링크는 지금도 볼 수 있습니다.";
}, 3000);
