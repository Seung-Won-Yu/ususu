// 지금 손에 든 휴대폰의 안드로이드 버전을 브라우저에게 물어본다. 알아낸 버전과 모델은 이 화면에만 쓴다. 그것으로 고른 폰 종류(fromOf)는 QR 코드의 주소에 들어간다.
// 요즘 브라우저는 주소창 이름표(User-Agent)에 버전을 가짜로 적으므로 Client Hints로 묻고, 못 물으면 모른다고 한다.
import { TALK } from "./rules.js";
export async function device(nav = navigator) {
  if (/iPhone/.test(nav.userAgent)) return { kind: "iphone" };
  try {
    const { platform, platformVersion, model } = await nav.userAgentData.getHighEntropyValues(["platformVersion", "model"]), os = parseInt(platformVersion, 10);
    return platform === "Android" && os > 0 ? { kind: /^(SM|SHV|SHW|GT)-/i.test(model) ? "galaxy" : "android", os, model } : null;
  } catch { return null; }
}
// 옛 폰에서 열었을 때 고를 ‘지금 폰’
export const fromOf = (d) => (!d ? null : d.kind === "iphone" ? "iphone" : d.kind === "android" ? "android" : d.os >= 12 ? "galaxy" : "oldgalaxy");
// ‘안드로이드 16이라’, ‘안드로이드 15라’처럼 숫자를 읽는 소리에 맞춘다.
export const osRa = (os) => `안드로이드 ${os}${/[2459]$/.test(os) ? "라" : "이라"}`;
// 아이폰은 브라우저가 iOS 버전을 제대로 알려 주지 않아 말하지 않는다.
export const talkOn = (d) => (!d || d.kind === "iphone" ? "" : `지금 든 휴대폰은 ${osRa(d.os)} 카카오톡이 ${d.os >= TALK ? "깔립니다" : "안 깔립니다"}.`);
