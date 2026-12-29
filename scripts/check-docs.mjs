// data/guide.json 에 적은 근거 문구가 공식 안내에 아직 있는지 확인한다.
// 문서가 바뀌면 다시 읽어야 할 곳을 알려 주고 종료 코드 1로 끝난다.
import { readFile } from "node:fs/promises";
const { docs } = JSON.parse(await readFile(new URL("../data/guide.json", import.meta.url), "utf8"));
const entities = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", rsquo: "'", lsquo: "'", "#39": "'", "#x27": "'" };
const text = (html) => html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&([a-z#0-9]+);/gi, (m, k) => entities[k.toLowerCase()] ?? m).replace(/\s+/g, " ");
const flat = (s) => s.replace(/\s/g, "");
const read = async (d) => {
  if (d.via) return [true, `건너뜀  ${d.title}: 브라우저로만 읽히는 문서라 사람이 확인해야 합니다`];
  try {
    const res = await fetch(d.url, { headers: { "user-agent": "Mozilla/5.0", "accept-language": "ko-KR,ko" }, signal: AbortSignal.timeout(25000) });
    if (!res.ok) return [false, `못 읽음 ${d.title}: ${res.status} ${d.url}`];
    return flat(text(await res.text())).includes(flat(d.phrase)) ? [true, `확인    ${d.title}`] : [false, `바뀜    ${d.title}: “${d.phrase}” 문구가 없습니다. ${d.url}`];
  } catch (e) { return [false, `못 읽음 ${d.title}: ${e.message} ${d.url}`]; }
};
const all = await Promise.all(Object.values(docs).map(read));
for (const [, line] of all) console.log(line);
process.exit(all.every(([ok]) => ok) ? 0 : 1);
