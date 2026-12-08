// Kunci deterministik artikel (URL utama, fallback judul) agar tetap cocok meski nomor baris bergeser.
function hash32(input: string, seed: number): string {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function computeExportArticleKey(
  sumberBerita?: string,
  judulBerita?: string
): string {
  const rawUrl = String(sumberBerita || "").trim();
  const rawTitle = String(judulBerita || "").trim();

  const normalized = /^https?:\/\//i.test(rawUrl)
    ? `u:${rawUrl.toLowerCase().replace(/\/+$/, "")}`
    : `t:${rawTitle.toLowerCase().replace(/\s+/g, " ")}`;

  const h1 = hash32(normalized, 0x811c9dc5);
  const h2 = hash32(normalized, 0x9e3779b9);
  const h3 = hash32(`#${normalized.length}:${normalized}`, 0x85ebca6b);
  const h4 = hash32(normalized.split("").reverse().join(""), 0xc2b2ae35);
  return `${h1}${h2}${h3}${h4}`;
}
