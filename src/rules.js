// 지금 폰과 새 폰을 고르면 무엇이 따라오고 무엇이 떨어지는지 정하는 규칙. 근거는 모두 공식 안내다(data/guide.json).
// 빌드(Node)와 브라우저가 같은 함수를 쓴다.
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const num = (n) => Number(n).toLocaleString("ko-KR");
// 숫자나 영문으로 끝나는 이름은 읽는 소리로 받침을 정한다.
const TAIL = { 0: 21, 1: 8, 3: 16, 6: 1, 7: 8, 8: 8, L: 8, M: 16, N: 4, R: 8 };
export function josa(word, withFinal, without) {
  const ch = word.at(-1), code = ch.charCodeAt(0) - 0xac00, final = code >= 0 && code <= 11171 ? code % 28 : (TAIL[ch.toUpperCase()] ?? 0);
  if (withFinal === "으로" && final === 8) return `${word}로`;
  return word + (final ? withFinal : without);
}
export const to = (w) => josa(w, "으로", "로"), obj = (w) => josa(w, "을", "를"), topic = (w) => josa(w, "은", "는"), subj = (w) => josa(w, "이", "가");

// 카톡은 두 폰 모두 안드로이드 12 이상일 때만 스마트 스위치로 옮겨져서, 갤럭시를 둘로 나눈다. opt는 고르는 목록에 보이는 이름이다.
export const FROMS = [{ id: "galaxy", ko: "갤럭시", opt: "갤럭시 (안드로이드 12 이상)" }, { id: "oldgalaxy", ko: "오래된 갤럭시", opt: "오래된 갤럭시 (안드로이드 11 이하)" }, { id: "android", ko: "LG 등 다른 안드로이드" }, { id: "iphone", ko: "아이폰" }];
export const ITEMS = [
  { id: "contacts", label: "연락처" }, { id: "photos", label: "사진" }, { id: "sms", label: "문자" },
  { id: "talk", label: "카톡 대화" }, { id: "talkpics", label: "카톡 사진" },
  { id: "transit", label: "교통카드 잔액", short: "교통카드" }, { id: "idcard", label: "모바일 신분증", short: "신분증" }, { id: "bank", label: "은행 인증서", short: "인증서" },
];
const MISS = "글만 백업되고 사진과 파일, 오픈채팅, 비밀채팅, 4,000자 이상인 긴 글은 빠집니다.";
// 카톡이 함께 옮겨지는 경우에도 권하는 예비 백업
const SPARE = (old) => `만약을 위해 ${old}의 카톡 더보기 → 설정 → 백업에서 ‘대화 임시 백업’도 해 두고 비밀번호를 적어 둡니다. 14일 안에만 되살릴 수 있습니다. ${MISS}`;
// 카카오는 기기를 바꾸기 전에 백업하라고만 안내한다. 새 폰에서 로그인한 뒤에도 옛 폰에 대화가 남는지는 확인하지 못해, 로그인보다 백업을 먼저 하라고 적는다.
const BACK = `새 폰에서 카톡에 로그인하기 전에, 옛 폰의 카톡 더보기 → 설정 → 백업에서 ‘대화 임시 백업’을 하고 비밀번호를 적어 둡니다. 새 폰에서는 쓰던 카카오계정으로 로그인하면서 14일 안에 ‘복원하기’를 누릅니다. 새 계정을 만들면 되찾을 수 없습니다. ${MISS}`;
// 복원 화면을 그냥 넘겼을 때
export const SKIP = "복원 화면을 그냥 넘겼다면 새 폰의 카톡을 지웠다 다시 깔면 또 나옵니다. 되살리기 전에 새로 백업하면 먼저 한 백업이 사라질 수 있습니다.";

// 연락처, 사진, 문자를 옮기는 방법. 저절로 옮겨지는 것이 아니라 이것을 해야 따라온다.
export function how(from, phone) {
  if (phone.kind === "galaxy") return { by: "스마트 스위치로", step: "새 폰에서 스마트 스위치 앱을 열고 옛 폰을 연결해 옮깁니다.", doc: "smart" };
  if (phone.kind !== "iphone") return { by: "‘앱과 데이터 복사’로", step: "새 폰을 처음 켤 때 ‘앱과 데이터 복사’를 고르고 옛 폰에서 옮깁니다.", doc: "google" };
  return from === "iphone" ? { by: "‘빠른 시작’으로", step: "새 아이폰을 켜서 옛 아이폰 가까이에 두고 ‘빠른 시작’으로 옮깁니다. iCloud 백업으로도 옮길 수 있습니다.", doc: ["quick", "icloud"] } : { by: "‘iOS로 이동’ 앱으로", step: "옛 폰에 ‘iOS로 이동’ 앱을 깔고, 새 아이폰을 처음 설정할 때 옮깁니다.", doc: "appleIn" };
}
// 카카오톡은 2026년 4월 13일부터 v11.0.0 이상만 쓸 수 있고, v11.0.0은 안드로이드 9부터 깔린다.
export const TALK = 9;
const SHUT = `옛 폰이 안드로이드 ${TALK - 1} 이하면 카톡이 이미 막혔을 수 있습니다. 그때는 로그인해 둔 PC 카톡에 `;
// s: stay 옮기면 따라온다 / gone 따로 챙기지 않으면 떨어진다 / never 새 폰에서 아예 못 쓴다
export function follow(from, phone) {
  const kind = phone.kind, gal = from === "galaxy" || from === "oldgalaxy", same = from === "galaxy" && kind === "galaxy", ios = from === "iphone" && kind === "iphone", old = !!phone.os && phone.os < TALK, worn = from === "oldgalaxy" || from === "android";
  const basic = { s: "stay", doc: how(from, phone).doc };
  const talk = old ? { s: "never", why: `${topic(phone.ko)} 안드로이드 ${phone.os} 폰입니다. 카카오톡은 2026년 4월 13일부터 안드로이드 ${TALK} 이상에서만 쓸 수 있습니다.`, doc: "talkNews", lost: "새 폰에서 카톡을 열 수 없어 지난 대화를 다시 볼 수 없습니다.", save: `남길 대화는 채팅방마다 메뉴 → 설정 → ‘대화내용 내보내기’에서 ‘${from === "iphone" ? "텍스트 메시지만 보내기" : "텍스트만 보내기"}’로 이메일에 보내 둡니다.${worn ? ` ${SHUT}대화가 남아 있는지 봅니다.` : ""}`, saveDoc: worn ? ["talkSave", "talkMove"] : "talkSave" }
    : same ? { s: "stay", mind: "두 폰 모두 안드로이드 12 이상이어야 하고, 새 폰의 버전이 옛 폰보다 낮으면 안 됩니다. 새 폰에 카톡을 먼저 깔면 옮겨지지 않습니다. 옮긴 뒤에는 바로 카톡을 열어 계정 비밀번호를 넣으세요.", spare: SPARE("옛 폰"), doc: ["smartTalk", "talk"] }
    : ios ? { s: "stay", mind: "iCloud 백업에는 앱 자료가 들어가지만, 카톡을 따로 말한 공식 안내는 찾지 못했습니다. 새 폰에서 대화가 보일 때까지 옛 아이폰을 지우지 마세요.", spare: SPARE("옛 아이폰"), doc: ["icloud", "talk"] }
    : { s: "gone", why: gal && kind === "galaxy" ? "스마트 스위치로 카톡을 옮기려면 두 폰 모두 안드로이드 12 이상이어야 합니다. 새 폰에서 로그인만 하면 대화가 비어 있습니다." : "새 폰에서 로그인만 하면 대화가 비어 있습니다.", save: worn ? `${BACK} ${SHUT}남은 대화를 백업합니다.` : BACK, doc: [...(gal && kind === "galaxy" ? ["smartTalk"] : []), "talk", "talkMove"] };
  const pics = old ? { s: "gone", why: "새 폰에서 카톡을 열 수 없어 카톡방 사진을 다시 볼 수 없습니다.", save: "남길 사진은 카톡방에서 갤러리로 내려받아 두면 다른 사진과 함께 옮겨집니다.", doc: "talk" }
    : same || ios ? { s: "stay", doc: talk.doc }
    : { s: "gone", why: "무료 백업에는 글만 들어가고 사진과 동영상은 빠집니다.", save: "남길 사진은 갤러리로 내려받습니다. 한꺼번에 옮기려면 유료 서비스인 톡클라우드로 백업합니다.", doc: "talk" };
  const refund = "모바일티머니 앱의 교통카드 → 환불신청을 먼저 합니다. 후불형이면 ‘충전형 서비스 전환’을 신청합니다. 삼성월렛이나 토스에서 쓰던 교통카드는 그 앱에서 환불받습니다. 옛 유심을 버리면 환불받을 수 없습니다.";
  const transit = from !== "iphone" ? (kind === "iphone" ? { s: "gone", why: "충전해 둔 잔액은 운영체제가 다른 폰으로 바로 옮길 수 없습니다.", save: `옛 폰에서 ${refund}`, doc: "tmoney" } : { s: "gone", why: "충전해 둔 잔액은 유심에 들어 있어, 유심을 바꾸면 새 폰에서 보이지 않습니다.", save: `유심을 새로 받는다면 ${refund}`, doc: "tmoney" })
    : ios ? { s: "gone", why: "애플페이 티머니는 카드를 따로 옮겨야 합니다.", save: "새 아이폰을 설정할 때나 지갑 앱의 카드 추가(+)에서 옮깁니다. 옛 아이폰이 가까이 있고 인터넷에 연결돼 있어야 합니다.", doc: "tmoney" }
    : { s: "gone", why: "충전해 둔 잔액은 운영체제가 다른 폰으로 바로 옮길 수 없습니다.", save: "옛 아이폰에서 먼저 환불받고, 새 폰에서 교통카드를 새로 등록해 충전합니다. 환불이 어려우면 티머니 고객센터(1644-0088)에 물어봅니다.", doc: "tmoney" };
  const idcard = phone.os < 8 ? { s: "never", why: "모바일신분증 앱은 안드로이드 8 이상에서만 됩니다. 실물 신분증을 갖고 다녀야 합니다.", doc: "mobileidApp" }
    : { s: "gone", why: "폰을 바꾸면 새로 발급받아야 합니다.", save: `${phone.nfc === "unknown" ? `${topic(phone.ko)} 발급에 쓰는 NFC가 있는지 확인하지 못했습니다. 신분증이 필요하면 사기 전에 매장에 물어봅니다. NFC가 있고 ` : ""}IC 신분증이 있으면 새 폰 뒷면에 대고 다시 발급받습니다. 없으면 주민센터나 운전면허시험장에 가야 합니다.`, doc: "mobileid" };
  const bank = { s: "gone", why: "인증서는 폰 안에 저장돼 있어 새 폰에 다시 저장해야 합니다.", save: `${old ? `안드로이드 ${phone.os}에서 은행 앱이 되는지 확인하지 못했습니다. 사기 전에 쓰는 은행에 물어봅니다. 된다면 ` : ""}새 폰의 은행 앱에서 인증서를 다시 저장합니다. 끝날 때까지 옛 폰을 초기화하지 않습니다.`, doc: "bank" };
  const by = { contacts: basic, photos: basic, sms: basic, talk, talkpics: pics, transit, idcard, bank };
  return ITEMS.map((i) => ({ ...i, ...by[i.id] }));
}
export const falls = (items) => items.filter((i) => i.s !== "stay"), gone = (items) => items.filter((i) => i.s === "gone"), todo = (items) => items.filter((i) => i.save), never = (items) => items.filter((i) => i.s === "never");
export const noTalk = (items) => items.some((i) => i.id === "talk" && i.s === "never");

// 큰 제목. 첫 줄은 고른 폰, 다음 두 줄은 답이다.
export const askLine = (from, phone) => `${from.ko}에서 ${to(phone.ko)} 바꾸면`;
// 두 화면 맞대기가 끝난 뒤 새 폰에 남는 말. 아예 못 쓰는 것과 옛 폰에서 챙길 것을 가른다.
export const landed = (from, phone, items) => { const no = never(items), when = `${from.ko}에서 ${to(phone.ko)} 바꿀 때`, names = (list) => topic(list.map((i) => (i.id === "talk" && i.s === "never" ? "카톡" : i.short ?? i.label)).join(", "));
  return [noTalk(items) ? "카톡이 안\u00a0깔립니다" : `${falls(items).length}가지가 안\u00a0들어왔습니다`, no.length ? `${when} ${names(no)} 새 폰에서 아예 못 씁니다. 옛 폰에서 챙길 것은 ${todo(items).length}가지입니다.` : `${when} ${names(falls(items))} 옛 폰에서 따로 챙겨야 합니다.`]; };
export const headline = (items) => (noTalk(items) ? ["카톡이", "안 깔립니다"] : [`${falls(items).length}가지가`, "안 따라옵니다"]);
export const sentence = (from, phone, items) => `${askLine(from, phone)} ${headline(items).join(" ")}`;
// 제목 아래 두 문장. 왜 그런지, 그리고 GenRank에서 센 AI의 답은 어땠는지만 말한다. 자세한 안내는 아래 목록이 맡는다.
// GenRank.com 질문을 부르는 짧은 이름. 편수를 말할 때 어느 질문의 답인지 함께 적는다.
export const NICK = { "electronics-phones-best-general-4": "효도폰", "electronics-phones-best-general-2": "가성비 폰", "electronics-phones-best-general-3": "카메라 좋은 폰", "electronics-phones-best-general-5": "폴더블폰", "smartphones-available-today-ko": "가장 좋은 스마트폰" };
export const nick = (slug) => NICK[slug] ?? "휴대폰";

export function lead(phone, items, { weeks }) {
  const b = phone.best, seen = b ? `${obj(nick(b.slug))} 물은 AI 답 ${num(b.answers)}편 중 ${num(b.n)}편이 이 폰을 ${b.text.endsWith("?") ? "꼽았습니다" : "권했습니다"}.` : phone.any ? "모델을 고르면 AI가 몇 편에서 권했는지도 보입니다." : `최근 ${weeks}주 답에서는 AI가 권하지 않은 폰입니다.`;
  if (noTalk(items)) {
    // “카톡 된다”는 답이 몇 주째 이어지는지. 한 주뿐이거나 끊겼으면 편수로 말한다. 새 주의 답을 아직 읽지 않았으면 읽은 것만으로 센다.
    const why = `안드로이드 ${phone.os} 폰이고, 카톡은 안드로이드 ${TALK}부터 됩니다.`, run = b?.run?.n ?? 0;
    if (run > 1) return [why, b.read < b.n ? `그런데 카톡도 된다는 AI 답이 ${kday(b.run.till).split("(")[0]} 주까지 ${run}주 내리 나왔습니다.` : `그런데 카톡도 된다는 AI 답이 ${run}주째 나오고 있습니다.`];
    return [why, `${b?.can ? "그런데 " : ""}${seen}`, b?.can ? `${b.read < b.n ? `원문을 읽은 ${num(b.read)}편 가운데 ${num(b.can)}편은` : b.can === b.n ? "모두" : `그중 ${num(b.can)}편은`} 카톡도 된다고 했습니다.` : ""].filter(Boolean);
  }
  // 안 따라오는 것 가운데, 이 폰을 권한 답이 한 번도 챙기라고 하지 않은 것
  // 원문을 아직 읽지 않은 답이 섞여 있으면 읽은 것만으로 말하고, 하나도 읽지 않았으면 말하지 않는다.
  const c = b?.care, fell = falls(items), mute = c?.of ? fell.filter((i) => c[i.id] === 0) : [], all = b && c?.of === b.n;
  const part = mute.length > 2 && mute.length < fell.length, what = !mute.length ? "" : part ? `${fell.length}가지 중 ${mute.length}가지는` : mute.length === fell.length ? `이 ${mute.length}가지를` : obj(mute.map((i) => i.short ?? i.label).join(", ")), none = part ? `${what} 챙기라고 한 답이 없었습니다.` : `${what} 챙기라고 한 답은 없었습니다.`;
  // 카톡이 옮겨지는 것은 두 폰의 버전이 맞을 때뿐이라, 이 조건만은 첫 화면에서 빼지 않는다.
  const only = items.some((i) => i.id === "talk" && i.s === "stay" && phone.kind === "galaxy") ? "카톡은 두 폰 모두 안드로이드 12 이상일 때만 따라옵니다." : "";
  return [...(!mute.length ? [seen] : all ? [`이 폰을 권한 AI 답 ${num(b.n)}편 가운데 ${none}`] : [seen, `원문을 읽은 ${num(c.of)}편 가운데 ${none}`]), only].filter(Boolean);
}

// AI에게 물을 때 덧붙일 말. 답에 늘 빠져 있던 것, 곧 지금 쓰는 폰과 옮겨야 할 것을 채운다.
const NOW = { galaxy: "갤럭시(안드로이드 12 이상)", oldgalaxy: "오래된 갤럭시(안드로이드 11 이하)", android: "LG 같은 안드로이드 폰", iphone: "아이폰" };
export const question = (from) => `부모님 폰을 바꿔 드리려고 합니다. 지금은 ${NOW[from.id]}를 쓰십니다. 카카오톡이 깔리는 안드로이드 ${TALK} 이상이나 아이폰으로 추천해 주세요. 폰마다 카톡 대화와 사진, 교통카드 잔액, 모바일 신분증, 은행 인증서를 새 폰으로 옮기는 방법도 출처와 함께 알려 주세요. 확인하지 못한 것은 모른다고 적어 주세요.`.replace(/(폰|아이폰)를 쓰십니다/, "$1을 쓰십니다");

// 날짜. 카톡 임시 백업은 14일 뒤에 지워진다. 백업한 날을 알면 그날부터, 모르면 새 폰 받는 날의 전날 밤부터 센다.
const DAY = 864e5, at = (d) => new Date(`${d}T00:00:00Z`);
export const isDay = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(at(d).getTime());
export const iso = (d) => d.toISOString().slice(0, 10);
export const plus = (day, n) => iso(new Date(at(day).getTime() + n * DAY));
export const deadline = (day, backed) => plus(isDay(backed) ? backed : plus(day, -1), 14);
export const needsBackup = (items) => items.some((i) => i.id === "talk" && i.s === "gone");
// 카톡을 백업한 날이 너무 일러 새 폰을 받는 날이면 이미 지워지는지. 그러면 챙긴 것으로 치지 않는다.
export const early = (items, day, backed) => needsBackup(items) && isDay(day) && isDay(backed) && deadline(day, backed) <= day;
export const settledDone = (items, marks, day, backed) => (early(items, day, backed) ? marks.filter((id) => id !== "talk") : marks);
export const kday = (d) => { const x = at(d); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일(${"일월화수목금토"[x.getUTCDay()]})`; };
const KEEP = "새 폰에서 카톡 대화가 보일 때까지 옛 폰과 옛 유심을 버리지 마세요.";
const first = (from, phone) => `먼저 연락처, 사진, 문자: ${how(from.id, phone).step}`, minds = (items) => items.filter((i) => i.mind).map((i) => `- ${i.label}: ${i.mind} ${i.spare}`);
const nos = (items) => never(items).map((i) => `- ${i.id === "talk" ? "카카오톡" : i.label}: ${i.why}`);

const fold = (line) => { const out = []; let cur = ""; for (const ch of line) { if (new TextEncoder().encode(cur + ch).length > 73) { out.push(cur); cur = " "; } cur += ch; } return [...out, cur].join("\r\n"); };
const ics = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
// 캘린더에 넣을 알림. 전날 밤 챙길 것과, 카톡 백업이 지워지기 전날이다. 카톡이 따라오는 폰도 예비 백업을 하므로 함께 넣고, 저녁 8시가 이미 지난 날은 뺀다. 이 서비스는 전날 밤에 열기 쉬워서, 날짜만 보면 울리지 않을 알림을 넣게 된다.
export function alarms(items, { day, backed }, now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 36e5), next = plus(iso(kst), kst.getUTCHours() >= 20 ? 1 : 0);
  if (!needsBackup(items) || early(items, day, backed)) backed = "";
  const eve = plus(day, -1), last = deadline(day, backed), before = plus(last, -1), start = before > next ? before : next;
  return [eve >= next && { id: "eve", start: eve }, !noTalk(items) && start <= last && { id: "talk", start, last, backed }].filter(Boolean);
}
export function calendar(from, phone, items, { day, backed, link }, now = new Date()) {
  const c = (d) => d.replaceAll("-", ""), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ""), on = Object.fromEntries(alarms(items, { day, backed }, now).map((a) => [a.id, a]));
  const event = (uid, start, title, text) => ["BEGIN:VEVENT", `UID:${uid}-${c(day)}@ususu`, `DTSTAMP:${stamp}`, `DTSTART;TZID=Asia/Seoul:${c(start)}T200000`, `DTEND;TZID=Asia/Seoul:${c(start)}T203000`, `SUMMARY:${ics(title)}`, `DESCRIPTION:${ics(text)}`, `URL:${link}`, "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", `DESCRIPTION:${ics(title)}`, "END:VALARM", "END:VEVENT"];
  const list = [...nos(items), ...todo(items).map((i) => `- ${i.label}: ${i.save}`), ...minds(items)].join("\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ususu//ko", "CALSCALE:GREGORIAN", "BEGIN:VTIMEZONE", "TZID:Asia/Seoul", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0900", "TZOFFSETTO:+0900", "TZNAME:KST", "END:STANDARD", "END:VTIMEZONE",
    ...(on.eve ? event("eve", on.eve.start, "내일 폰 바꾸기 전에 챙길 것", `${askLine(from, phone)} 챙길 것입니다.\n${first(from, phone)}\n${list}\n${link}`) : []),
    ...(on.talk ? event("talk", on.talk.start, "새 폰에 카톡 대화가 보이나요? 백업은 14일만 남습니다", `${isDay(on.talk.backed) ? `${kday(on.talk.backed)}에` : "전날 밤에"} 백업했다면 ${kday(on.talk.last)}까지만 되살릴 수 있습니다. ${SKIP} ${KEEP}\n${link}`) : []),
    "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
// 가족에게 보낼 글
export function memo(from, phone, items, { day, backed, done = [], link }) {
  if (early(items, day, backed)) { done = settledDone(items, done, day, backed); backed = ""; }
  const all = todo(items), left = all.filter((i) => !done.includes(i.id)), ok = all.filter((i) => done.includes(i.id));
  return [`[${askLine(from, phone)} 챙길 것]`, first(from, phone), ...nos(items), ...left.map((i) => `- ${i.label}: ${i.save}`), ...minds(items), ok.length ? `챙긴 것: ${ok.map((i) => i.label).join(", ")}` : "",
    day ? `새 폰 받는 날: ${kday(day)}` : "", !noTalk(items) && (day || isDay(backed)) ? `카톡 ${needsBackup(items) ? "임시" : "예비"} 백업은 ${kday(deadline(day, backed))}까지만 되살릴 수 있습니다.` : "", `${noTalk(items) ? "다 옮긴 것을 확인할 때까지 옛 폰과 옛 유심을 버리지 마세요." : KEEP}`, link].filter(Boolean).join("\n");
}

// 매주 다시 세므로 마지막으로 잰 주의 첫날이 2주 넘게 지났으면 묵은 숫자다.
export const stale = (weeks, today) => isDay(today) && plus(weeks[0], 9) < today;

// 받은 AI 답을 붙여 넣으면 그 안에서 폰 이름을 찾는다. 긴 이름부터 찾아 “A17”이 “A17 LTE”를 두 번 세지 않게 한다.
export const plain = (s) => s.toLowerCase().replace(/\b(5g|lte|4g)\b/g, " ").replace(/galaxy/g, "갤럭시").replace(/iphone/g, "아이폰").replace(/pro/g, "프로").replace(/max/g, "맥스").replace(/ultra/g, "울트라").replace(/fold(?!er)/g, "폴드").replace(/folder/g, "폴더").replace(/flip/g, "플립").replace(/[\s\-_*()]/g, "");
export function findPhones(text, phones) {
  let t = plain(text); const out = [];
  const names = phones.flatMap((p) => { const n = plain(p.ko); return [[n, p], ...(n.startsWith("갤럭시") && /\d/.test(n) && p.id !== "galaxy-folder2" ? [[n.slice(3), p]] : [])]; }).sort((a, b) => b[0].length - a[0].length);
  for (const [name, p] of names) { const re = new RegExp(`${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![0-9])`, "g"), i = t.search(re); if (i < 0) continue; if (!out.some((o) => o.p === p)) out.push({ p, i }); t = t.replace(re, (m) => "·".repeat(m.length)); }
  return out.sort((a, b) => a.i - b.i).map((o) => o.p);
}
