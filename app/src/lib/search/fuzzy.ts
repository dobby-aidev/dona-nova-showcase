/**
 * DONA NOVA — Lightweight Turkish-Aware Fuzzy Search
 * Harici paket gerektirmeden TR karakterleri (ç, ğ, ı, ö, ş, ü) normalize eder
 * ve çoklu kelime/alt-dize skorlaması yapar.
 */

import type { InfrastructureAsset } from "@/types/infrastructure";

const TR_CHAR_MAP: Record<string, string> = {
  ç: "c",
  Ç: "c",
  ğ: "g",
  Ğ: "g",
  ı: "i",
  İ: "i",
  I: "i",
  ö: "o",
  Ö: "o",
  ş: "s",
  Ş: "s",
  ü: "u",
  Ü: "u",
};

export function normalizeText(input: string): string {
  return input
    .replace(/[çÇğĞıİIöÖşŞüÜ]/g, (ch) => TR_CHAR_MAP[ch] || ch)
    .toLowerCase()
    .trim();
}

export function searchAssetsFuzzy(
  assets: InfrastructureAsset[],
  rawQuery: string,
  limit?: number
): InfrastructureAsset[] {
  const normQuery = normalizeText(rawQuery);
  if (!normQuery) return typeof limit === "number" ? assets.slice(0, limit) : assets;

  const tokens = normQuery.split(/\s+/).filter(Boolean);
  const scored: Array<{ asset: InfrastructureAsset; score: number }> = [];

  for (const asset of assets) {
    const nameNorm = normalizeText(asset.name);
    const countryNorm = normalizeText(asset.country);
    const typeNorm = normalizeText(asset.type || "");
    const ownerNorm = normalizeText(asset.owner || "");
    const tagsNorm = normalizeText((asset.tags || []).join(" "));
    const descNorm = normalizeText(asset.description || "");

    let score = 0;
    let allTokensMatched = true;

    for (const tok of tokens) {
      let tokenScore = 0;
      if (nameNorm.startsWith(tok)) tokenScore += 10;
      else if (nameNorm.includes(tok)) tokenScore += 6;
      if (countryNorm.includes(tok)) tokenScore += 4;
      if (typeNorm.includes(tok)) tokenScore += 3;
      if (ownerNorm.includes(tok)) tokenScore += 2;
      if (tagsNorm.includes(tok)) tokenScore += 2;
      if (descNorm.includes(tok)) tokenScore += 1;

      if (tokenScore === 0) {
        allTokensMatched = false;
        break;
      }
      score += tokenScore;
    }

    if (allTokensMatched && score > 0) {
      scored.push({ asset, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const results = scored.map((s) => s.asset);
  return typeof limit === "number" ? results.slice(0, limit) : results;
}
