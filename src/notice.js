// 빈 결과, 끊김, 실패 때 하는 말을 한곳에 모은다. 무엇이 안 됐는지와 지금 할 수 있는 일을 함께 적는다.
// 화면을 움직이는 파일 자체를 못 받았을 때와 3초 넘게 느릴 때의 안내는 그 파일들보다 먼저 도는 boot.js가 맡는다.
import { esc, num, obj } from "./rules.js";
const ANYWAY = "아래에서 종류만 골라도 무엇이 떨어지는지 볼 수 있습니다.";
export const NOTICE = {
  // 찾기에서 맞는 폰이 없을 때
  none: (word, data) => { const w = word.trim(); return `<b>“${esc(w)}”${esc(obj(w).slice(w.length))} 찾지 못했습니다.</b> 최근 ${data.weeks.length}주 AI 답 ${num(data.answers)}편에서 자주 권한 폰만 모아 두었습니다. 이름을 줄여 보거나, ${ANYWAY}`; },
  // 주소에 적힌 폰이 없을 때
  missing: (phone, pick = true) => `<b>주소에 적힌 폰을 찾지 못했습니다.</b> 대신 ${esc(obj(phone.ko))} 보여 드립니다.${pick ? ' <button class="text" type="button" data-open="to">폰 고르기</button>' : ""}`,
  // 두 화면 맞대기의 파일을 받지 못했거나 그리다 멈췄을 때
  broken: (href) => `<b>화면을 움직이는 파일을 다 받지 못했습니다.</b> <a href="">다시 불러오기</a> 또는 <a href="${esc(href)}">챙길 것 바로 보기</a>`,
  // 붙여 넣은 답에 아는 폰이 없을 때
  unread: () => `<b>아는 폰 이름을 찾지 못했습니다.</b> “갤럭시 A17”처럼 모델 이름이 든 부분을 붙여 넣어 주세요. <button class="text" type="button" data-open="to">폰을 직접 고르기</button>`,
  offline: () => "<b>인터넷이 끊겼습니다.</b> 지금 열린 화면은 그대로 쓸 수 있습니다. 챙긴 것은 이 브라우저에 남습니다.",
  noshot: () => "그림을 그리지 못했습니다. 챙길 것을 글로 보내 주세요.",
  noshare: () => "보내기 창을 열지 못했습니다. 다시 눌러 주세요.",
  nocopy: () => "자동으로 복사하지 못했습니다. 아래 글을 직접 복사하세요.",
};
