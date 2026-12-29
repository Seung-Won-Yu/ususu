// GenRank.com API에서 휴대폰 질문 다섯 개의 최근 10주 답변을 받아 data/raw 에 저장한다.
// 키는 환경 변수 GENRANK_API_KEY 에서만 읽는다. data/raw 는 저장소에 올리지 않는다.
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SLUGS, WEEKS } from "./build-data.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(ROOT, "data", "raw");
const BASE = "https://www.genrank.com/api/v2";
const KEY = process.env.GENRANK_API_KEY;
if (!KEY) {
  console.error("GENRANK_API_KEY 환경 변수가 없습니다. https://www.genrank.com/api-key 에서 받을 수 있습니다.");
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = (p) => access(p).then(() => true, () => false);
let calls = 0;
let quota = null;

async function api(path, params = {}) {
  const url = `${BASE}${path}?${new URLSearchParams({ language: "ko", ...params })}`;
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
    calls++;
    quota = res.headers.get("x-quota-remaining") ?? quota;
    if (res.ok) {
      if (Number(res.headers.get("x-ratelimit-remaining") ?? 1) < 1) {
        const reset = Number(res.headers.get("x-ratelimit-reset")) * 1000 - Date.now();
        await sleep(Math.min(Math.max(reset, 1000), 61000));
      }
      return res.json();
    }
    const body = await res.json().catch(() => ({}));
    if (body.code === "WEEK_NOT_MEASURED" || res.status === 404) return null;
    if (body.code === "QUOTA_EXCEEDED") throw new Error(`한도를 다 썼습니다: ${body.error}`);
    if (res.status === 429 || res.status >= 500) {
      await sleep((Number(res.headers.get("retry-after")) || 5 * attempt) * 1000 + 300);
      continue;
    }
    throw new Error(`${res.status} ${path}: ${body.error ?? ""}`);
  }
  throw new Error(`다섯 번 시도했지만 받지 못했습니다: ${path}`);
}

async function cached(file, load) {
  const p = join(RAW, file);
  const old = (await exists(p)) ? JSON.parse(await readFile(p, "utf8")) : null;
  if (old) return old;
  const data = await load();
  if (!data) return null; // 아직 측정되지 않은 주는 저장하지 않고 다음에 다시 묻는다.
  await mkdir(dirname(p), { recursive: true });
  await writeFile(p, JSON.stringify(data));
  return data;
}

const { runs } = await api("/runs", { scope: "national", weeks: String(WEEKS + 2) });
const weeks = [...new Set(runs.filter((r) => r.status === "completed").map((r) => r.week_start))].sort().reverse().slice(0, WEEKS);
const latest = weeks[0];

const published = join(ROOT, "data", "genrank.json");
if (!process.argv.includes("--force") && (await exists(published))) {
  const now = JSON.parse(await readFile(published, "utf8"));
  // 최신 주를 일부 질문만 받아 둔 채였으면 끝내지 않고 빠진 것을 마저 받는다.
  if (now.weeks?.[0] === latest && now.asked?.[latest]?.questions >= SLUGS.length) {
    console.log(`새로 측정된 주가 없습니다 (${latest}).`);
    process.exit(0);
  }
}

console.log(`질문 ${SLUGS.length}개, 주 ${weeks.join(", ")}`);
for (const week of weeks) {
  let got = 0;
  for (const slug of SLUGS) {
    const data = await cached(`${week}/q/${slug}.json`, () => api(`/questions/${slug}/results`, { week }));
    if (data) got++;
  }
  console.log(`${week}: ${got}개 받음 (호출 ${calls}, 오늘 남은 한도 ${quota})`);
}
await writeFile(join(RAW, "latest.json"), JSON.stringify({ weeks, slugs: SLUGS }));
