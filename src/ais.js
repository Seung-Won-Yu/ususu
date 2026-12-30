// GenRank가 재는 AI의 이름. GenRank.com 화면에 보이는 이름을 따른다. 모델 판번호가 바뀌어도 같은 AI로 이어서 센다. id는 주소(ai/claude/)에 쓴다.
const AIS = [["claude", "Claude", /claude/i], ["chatgpt", "ChatGPT", /gpt/i], ["gemini", "Gemini", /gemini/i], ["google-overviews", "구글 AI 개요", /ai overviews?/i], ["google-mode", "구글 AI 모드", /ai mode/i], ["naver-briefing", "네이버 AI 브리핑", /ai briefing/i], ["naver-tab", "네이버 AI 탭", /ai tab/i], ["copilot", "코파일럿", /copilot/i], ["perplexity", "퍼플렉시티", /perplexity/i], ["grok", "그록", /grok/i]];
export const aiOf = (name) => { const hit = AIS.find(([, , re]) => re.test(name)); return hit ? { id: hit[0], ko: hit[1] } : { id: slug(name), ko: name }; };
// 처음 보는 AI도 이름마다 주소가 달라야 한다. 한글이 섞인 이름은 글자 번호로 적는다.
const slug = (name) => (/^[\x20-\x7e]+$/.test(name) ? name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : [...name].map((c) => c.codePointAt(0).toString(36)).join("-"));
