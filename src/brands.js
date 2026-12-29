// 폰 이름으로 브랜드를 정한다. 브랜드 쪽(brands/samsung/ 등)과 폰 고르는 창이 함께 쓴다.
export const BRANDS = [
  { id: "samsung", ko: "삼성", test: (p) => p.kind === "galaxy" },
  { id: "apple", ko: "애플", test: (p) => p.kind === "iphone" },
  { id: "google", ko: "구글", test: (p) => p.id.startsWith("pixel") },
  { id: "xiaomi", ko: "샤오미", test: (p) => /^(xiaomi|redmi|poco)/.test(p.id), also: "레드미와 포코 포함" },
  { id: "motorola", ko: "모토로라", test: (p) => p.id.startsWith("motorola") },
  { id: "vivo", ko: "비보", test: (p) => p.id.startsWith("vivo") },
  { id: "oppo", ko: "오포", test: (p) => p.id.startsWith("oppo") },
  { id: "oneplus", ko: "원플러스", test: (p) => p.id.startsWith("oneplus") },
];
export const brandOf = (p) => BRANDS.find((b) => b.test(p));
