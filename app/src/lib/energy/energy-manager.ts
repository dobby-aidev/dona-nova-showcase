/**
 * DONA NOVA — Earth & Space AI Energy Systems Manager
 *
 * Harici LLM veya ücretli API gerektirmeden, açık kaynak veri seti
 * (facilities.json) ve fiziksel enerji mühendisliği formülleriyle
 * Dünya + Uzay yapay zeka enerji dengesini yönetir.
 */

import type { InfrastructureAsset } from "@/types/infrastructure";
import { estimateWaterStress } from "@/lib/data-sources/water-stress";

export interface GlobalEnergyBalance {
  earthTotalCapacityMW: number;
  earthBaseloadMW: number;
  earthRenewableMW: number;
  aiDatacenterLoadMW: number;
  aiDatacenterEstimatedAnnualTWh: number;
  averageAiPue: number;
  spaceOrbitalCapacityMW: number;
  orbitalSolarIrradianceWm2: number;
  baseloadCoverageRatio: number;
  totalAssetsAnalyzed: number;
  categoryCounts: Record<string, number>;
  topRegions: Array<{ region: string; totalMW: number; assetCount: number }>;
}

export interface GridAnomalyAlert {
  id: string;
  assetId: string;
  assetName: string;
  country: string;
  severity: "critical" | "warning" | "info";
  type: "water_stress_cooling" | "baseload_bottleneck" | "orbital_advantage";
  messageTr: string;
  messageEn: string;
  capacityMW: number;
}

export interface OrbitalVsTerrestrialComparison {
  demandMW: number;
  terrestrial: {
    effectiveGridLoadMW: number;
    assumedPue: number;
    annualEnergyTWh: number;
    coolingWaterMillionLitersPerYear: number;
    capacityFactor: number;
  };
  orbital: {
    solarIrradianceWm2: number;
    capacityFactor: number;
    coolingWaterMillionLitersPerYear: number;
    requiredSolarArrayKm2: number;
    radiativeCoolingTempK: number;
  };
}

/**
 * Kapasite metninden veya capacityMW alanından sayısal MW değeri çıkarır.
 */
export function parseCapacityMW(asset: InfrastructureAsset): number {
  if (typeof asset.capacityMW === "number" && Number.isFinite(asset.capacityMW)) {
    return asset.capacityMW;
  }
  const raw = asset.capacity || "";
  if (!raw) return 0;

  const gwMatch = raw.match(/([\d.,]+)\s*GW/i);
  if (gwMatch) {
    const val = parseFloat(gwMatch[1].replace(/,/g, ""));
    return Number.isFinite(val) ? Math.round(val * 1000) : 0;
  }

  const mwMatch = raw.match(/([\d.,]+)\s*MW/i);
  if (mwMatch) {
    const val = parseFloat(mwMatch[1].replace(/,/g, ""));
    return Number.isFinite(val) ? Math.round(val) : 0;
  }

  const numMatch = raw.match(/([\d.,]+)/);
  if (numMatch && (asset.category === "elektrik" || asset.category === "energy" || asset.category === "space_energy")) {
    const val = parseFloat(numMatch[1].replace(/,/g, ""));
    return Number.isFinite(val) ? Math.round(val) : 0;
  }

  return 0;
}

/**
 * Açık kaynak Uzay / Yörünge AI Compute & Space-Based Solar Power (SBSP) referans düğümleri.
 */
export function getSpaceEnergyNodes(): InfrastructureAsset[] {
  const now = new Date().toISOString();
  return [
    {
      id: "space-leo-ai-sun-sync-1",
      name: "LEO Dawn-Dusk AI Compute Cluster (SSO-1)",
      category: "space_energy",
      subtype: "orbital_compute",
      type: "Orbital AI Compute (Sun-Synchronous LEO)",
      capacity: "120 MW",
      capacityMW: 120,
      country: "Low Earth Orbit (650 km)",
      countryCode: "ORB",
      status: "planned",
      owner: "Open Orbital AI Consortium",
      flagEmoji: "🛰️",
      lat: 28.5,
      lng: -80.6,
      coordinates: "LEO 650 km · 98° SSO",
      completionYear: "2028",
      description:
        "Alçak Dünya Yörüngesi'nde (650 km) kesintisiz güneş enerjisiyle çalışan ve su tüketmeyen uzay AI hesaplama kümesi.",
      tags: ["Space AI", "LEO", "Orbital Compute", "Zero Water"],
      spaceTelemetry: {
        orbitType: "LEO",
        altitudeKm: 650,
        inclinationDeg: 98.0,
        solarIrradianceWm2: 1361,
        beamedPowerMW: 120,
        radiativeCoolingK: 250,
      },
      aiEnergyProfile: {
        pue: 1.04,
        coolingSource: "radiative_space",
        waterStressIndex: 0,
        carbonIntensityGCo2Kwh: 0,
      },
      dataMeta: {
        source: "esa_sbsp",
        sourceName: "DONA NOVA Orbital Energy Model",
        lastUpdated: now,
        reliability: "estimated",
        updateFrequency: "static",
      },
    },
    {
      id: "space-geo-sbsp-atlantic",
      name: "GEO Solar Power Satellite (Atlantic Beam-1)",
      category: "space_energy",
      subtype: "orbital_solar",
      type: "Space-Based Solar Power (GEO SBSP)",
      capacity: "2,000 MW",
      capacityMW: 2000,
      country: "Geostationary Orbit (35,786 km)",
      countryCode: "ORB",
      status: "planned",
      owner: "SOLARIS / Open SBSP Initiative",
      flagEmoji: "☀️",
      lat: 0.0,
      lng: -30.0,
      coordinates: "GEO 35,786 km · 30° W",
      completionYear: "2032",
      description:
        "35,786 km yörüngede kesintisiz güneş enerjisi toplayıp Dünya'daki AI veri merkezlerine temiz baz yük aktaran uydu istasyonu.",
      tags: ["SBSP", "GEO", "Baseload Solar", "Microwave Beam"],
      spaceTelemetry: {
        orbitType: "GEO",
        altitudeKm: 35786,
        inclinationDeg: 0.1,
        solarIrradianceWm2: 1361,
        beamedPowerMW: 2000,
        radiativeCoolingK: 220,
      },
      aiEnergyProfile: {
        pue: 1.05,
        coolingSource: "radiative_space",
        waterStressIndex: 0,
        carbonIntensityGCo2Kwh: 12,
      },
      dataMeta: {
        source: "esa_sbsp",
        sourceName: "ESA SOLARIS / Open SBSP Reference",
        lastUpdated: now,
        reliability: "estimated",
        updateFrequency: "static",
      },
    },
    {
      id: "space-geo-sbsp-pacific",
      name: "GEO Solar Power Satellite (Pacific Rim-2)",
      category: "space_energy",
      subtype: "orbital_solar",
      type: "Space-Based Solar Power (GEO SBSP)",
      capacity: "1,500 MW",
      capacityMW: 1500,
      country: "Geostationary Orbit (35,786 km)",
      countryCode: "ORB",
      status: "planned",
      owner: "OHISAMA / Pacific SBSP Mesh",
      flagEmoji: "🛰️",
      lat: 0.0,
      lng: 140.0,
      coordinates: "GEO 35,786 km · 140° E",
      completionYear: "2031",
      description:
        "Pasifik bölgesindeki AI veri merkezleri için yörüngeden kesintisiz güneş enerjisi sağlayan uydu güç istasyonu.",
      tags: ["SBSP", "GEO", "Pacific", "Clean Baseload"],
      spaceTelemetry: {
        orbitType: "GEO",
        altitudeKm: 35786,
        inclinationDeg: 0.2,
        solarIrradianceWm2: 1361,
        beamedPowerMW: 1500,
        radiativeCoolingK: 220,
      },
      aiEnergyProfile: {
        pue: 1.05,
        coolingSource: "radiative_space",
        waterStressIndex: 0,
        carbonIntensityGCo2Kwh: 12,
      },
      dataMeta: {
        source: "nasa_power",
        sourceName: "NASA / JAXA SBSP Open Reference",
        lastUpdated: now,
        reliability: "estimated",
        updateFrequency: "static",
      },
    },
    {
      id: "space-lunar-fission-south",
      name: "Lunar South Pole Fission & AI Relay",
      category: "space_energy",
      subtype: "lunar_fission",
      type: "Lunar Surface Fission Power",
      capacity: "40 MW",
      capacityMW: 40,
      country: "Lunar South Pole (Shackleton Rim)",
      countryCode: "LUN",
      status: "planned",
      owner: "Open Lunar Infrastructure",
      flagEmoji: "🌑",
      lat: -89.5,
      lng: 0.0,
      coordinates: "89.5° S · Shackleton Crater",
      completionYear: "2034",
      description:
        "Ay Güney Kutbu'nda 14 günlük gece boyunca kesintisiz güç ve otonom AI telemetri desteği sağlayan kompakt fisyon ünitesi.",
      tags: ["Lunar", "Fission", "Deep Space AI", "Baseload"],
      spaceTelemetry: {
        orbitType: "Lunar",
        altitudeKm: 384400,
        inclinationDeg: 5.1,
        solarIrradianceWm2: 1361,
        beamedPowerMW: 40,
        radiativeCoolingK: 110,
      },
      aiEnergyProfile: {
        pue: 1.08,
        coolingSource: "radiative_space",
        waterStressIndex: 0,
        carbonIntensityGCo2Kwh: 0,
      },
      dataMeta: {
        source: "nasa_power",
        sourceName: "NASA Fission Surface Power Reference",
        lastUpdated: now,
        reliability: "estimated",
        updateFrequency: "static",
      },
    },
  ];
}

/**
 * Dünya ve Uzay tesisleri için birleşik AI Enerji Dengesi hesaplar.
 */
export function computeGlobalEnergyBalance(assets: InfrastructureAsset[]): GlobalEnergyBalance {
  const allAssets = assets.some((a) => a.category === "space_energy")
    ? assets
    : [...assets, ...getSpaceEnergyNodes()];

  let earthTotalCapacityMW = 0;
  let earthBaseloadMW = 0;
  let earthRenewableMW = 0;
  let aiDatacenterLoadMW = 0;
  let spaceOrbitalCapacityMW = 0;

  const categoryCounts: Record<string, number> = {};
  const regionMap = new Map<string, { totalMW: number; assetCount: number }>();

  for (const asset of allAssets) {
    categoryCounts[asset.category] = (categoryCounts[asset.category] || 0) + 1;
    const mw = parseCapacityMW(asset);
    const typeStr = (asset.type || asset.subtype || "").toLowerCase();

    if (asset.category === "space_energy") {
      spaceOrbitalCapacityMW += mw;
    } else if (asset.category === "datacenter") {
      const dcMW = mw > 0 ? mw : 45; // Ortalama hyperscale AI kümesi tahmini
      aiDatacenterLoadMW += dcMW;
    } else if (asset.category === "elektrik" || asset.category === "energy" || (asset.category === "su" && typeStr.includes("hes"))) {
      earthTotalCapacityMW += mw;
      if (
        typeStr.includes("nükleer") ||
        typeStr.includes("nuclear") ||
        typeStr.includes("termik") ||
        typeStr.includes("gas") ||
        typeStr.includes("coal") ||
        typeStr.includes("hidro") ||
        typeStr.includes("hydro") ||
        typeStr.includes("hes") ||
        typeStr.includes("baraj")
      ) {
        earthBaseloadMW += mw;
      }
      if (
        typeStr.includes("güneş") ||
        typeStr.includes("solar") ||
        typeStr.includes("rüzgar") ||
        typeStr.includes("wind") ||
        typeStr.includes("hidro") ||
        typeStr.includes("hydro") ||
        typeStr.includes("jeotermal") ||
        typeStr.includes("geothermal")
      ) {
        earthRenewableMW += mw;
      }
    }

    const regionKey = asset.country.split("(")[0].trim() || "Global";
    const cur = regionMap.get(regionKey) || { totalMW: 0, assetCount: 0 };
    cur.totalMW += mw;
    cur.assetCount += 1;
    regionMap.set(regionKey, cur);
  }

  const averageAiPue = 1.28;
  const aiDatacenterEstimatedAnnualTWh = Number(
    ((aiDatacenterLoadMW * averageAiPue * 8760) / 1_000_000).toFixed(2)
  );
  const baseloadCoverageRatio =
    aiDatacenterLoadMW > 0
      ? Number((earthBaseloadMW / (aiDatacenterLoadMW * averageAiPue)).toFixed(2))
      : 1;

  const topRegions = Array.from(regionMap.entries())
    .map(([region, stats]) => ({ region, ...stats }))
    .sort((a, b) => b.totalMW - a.totalMW)
    .slice(0, 8);

  return {
    earthTotalCapacityMW,
    earthBaseloadMW,
    earthRenewableMW,
    aiDatacenterLoadMW,
    aiDatacenterEstimatedAnnualTWh,
    averageAiPue,
    spaceOrbitalCapacityMW,
    orbitalSolarIrradianceWm2: 1361,
    baseloadCoverageRatio,
    totalAssetsAnalyzed: allAssets.length,
    categoryCounts,
    topRegions,
  };
}

/**
 * Yüksek su stresli AI veri merkezleri ve kritik enerji darboğazlarını tespit eder.
 */
export function detectGridAnomalies(assets: InfrastructureAsset[]): GridAnomalyAlert[] {
  const alerts: GridAnomalyAlert[] = [];

  for (const asset of assets) {
    if (asset.category !== "datacenter") continue;
    const stress = estimateWaterStress(asset.lat, asset.lng);
    const mw = parseCapacityMW(asset) || 50;

    if (stress.stressLevel >= 4) {
      alerts.push({
        id: `anom-water-${asset.id}`,
        assetId: asset.id,
        assetName: asset.name,
        country: asset.country,
        severity: "critical",
        type: "water_stress_cooling",
        capacityMW: mw,
        messageTr: `${asset.name}: WRI su stresi seviyesi ${stress.stressLevel}/5 (${stress.stressLabel}). AI soğutma için kapalı devre veya yörünge/kıyı taşınımı önerilir.`,
        messageEn: `${asset.name}: WRI water stress ${stress.stressLevel}/5 (${stress.stressLabel}). Closed-loop cooling or orbital/coastal workload shifting recommended.`,
      });
    }
    if (alerts.length >= 12) break;
  }

  return alerts;
}

/**
 * Verilen AI kümesi talebi (MW) için Dünya Şebekesi vs Uzay (Orbital SBSP / Compute) karşılaştırması yapar.
 */
export function evaluateOrbitalVsTerrestrial(demandMW: number): OrbitalVsTerrestrialComparison {
  const safeDemand = Math.max(1, demandMW);
  const assumedPue = 1.28;
  const effectiveGridLoadMW = Number((safeDemand * assumedPue).toFixed(1));
  const annualEnergyTWh = Number(((effectiveGridLoadMW * 8760) / 1_000_000).toFixed(3));
  // Ortalama evaporatif soğutma ~ 1.8 L/kWh
  const coolingWaterMillionLitersPerYear = Number((annualEnergyTWh * 1_000_000_000 * 1.8 / 1_000_000).toFixed(1));

  // Yörünge Güneş: 1361 W/m², ~%28 PV + güç iletim verimi -> ~380 W/m² net, %95 kapasite faktörü
  const requiredSolarArrayKm2 = Number(((safeDemand * 1_000_000) / (380 * 1_000_000)).toFixed(2));

  return {
    demandMW: safeDemand,
    terrestrial: {
      effectiveGridLoadMW,
      assumedPue,
      annualEnergyTWh,
      coolingWaterMillionLitersPerYear,
      capacityFactor: 0.85,
    },
    orbital: {
      solarIrradianceWm2: 1361,
      capacityFactor: 0.96,
      coolingWaterMillionLitersPerYear: 0,
      requiredSolarArrayKm2,
      radiativeCoolingTempK: 250,
    },
  };
}

/**
 * Seçili tek bir tesis veya uydu için detaylı yerel enerji & risk özeti üretir.
 */
export function analyzeSelectedAsset(asset: InfrastructureAsset, lang: "tr" | "en" = "tr"): string {
  const mw = parseCapacityMW(asset);
  const isSpace = asset.category === "space_energy";

  if (isSpace) {
    const alt = asset.spaceTelemetry?.altitudeKm ?? 550;
    const orbit = asset.spaceTelemetry?.orbitType ?? "LEO";
    return lang === "tr"
      ? `🛰️ ${asset.name}\n• Yörünge: ${orbit} (${alt.toLocaleString()} km) · 1,361 W/m² güneş ışınımı\n• Soğutma Suyu: 0 L (Pasif uzay radyatif soğutma)\n• Durum: ${asset.status} · Operatör: ${asset.owner || "Açık Konsorsiyum"}`
      : `🛰️ ${asset.name}\n• Orbit: ${orbit} (${alt.toLocaleString()} km) · 1,361 W/m² solar irradiance\n• Cooling Water: 0 L (Passive radiative cooling)\n• Status: ${asset.status} · Operator: ${asset.owner || "Open Consortium"}`;
  }

  const stress = estimateWaterStress(asset.lat, asset.lng);
  const cmp = mw > 0 ? evaluateOrbitalVsTerrestrial(mw) : null;

  if (lang === "tr") {
    return [
      `📍 ${asset.name} (${asset.country})`,
      `• Kapasite: ${mw > 0 ? `${mw.toLocaleString()} MW` : asset.capacity || "N/A"} · Durum: ${asset.status}`,
      `• Su Stresi (WRI): ${stress.stressLevel}/5 (${stress.stressLabel})`,
      cmp ? `• Eşdeğer Yörünge Paneli: ${cmp.orbital.requiredSolarArrayKm2} km² (0 L su)` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `📍 ${asset.name} (${asset.country})`,
    `• Capacity: ${mw > 0 ? `${mw.toLocaleString()} MW` : asset.capacity || "N/A"} · Status: ${asset.status}`,
    `• Water Stress (WRI): ${stress.stressLevel}/5 (${stress.stressLabel})`,
    cmp ? `• Equivalent Orbital Array: ${cmp.orbital.requiredSolarArrayKm2} km² (0 L water)` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Harici LLM API olmadan yerel veri seti + fiziksel enerji motorundan
 * doğal dil sorularını yanıtlar.
 */
export function answerEnergyQuery(
  rawQuery: string,
  assets: InfrastructureAsset[],
  lang: "tr" | "en" = "tr"
): { reply: string; matchedAssets: InfrastructureAsset[] } {
  const q = rawQuery.toLowerCase().trim();
  const allAssets = assets.some((a) => a.category === "space_energy")
    ? assets
    : [...assets, ...getSpaceEnergyNodes()];

  const balance = computeGlobalEnergyBalance(allAssets);
  const anomalies = detectGridAnomalies(allAssets);

  // 0. What-If Kapasite Hesaplayıcı (örn. "500 MW", "1.5 GW")
  const whatIfMatch = q.match(/(\d+(?:[.,]\d+)?)\s*(mw|gw)\b/i);
  if (whatIfMatch && (q.includes("kur") || q.includes("gerek") || q.includes("need") || q.includes("what if") || q.includes("ihtiyaç") || q.includes("veri merkezi") || q.includes("datacenter") || q.includes("hesapla"))) {
    const rawNum = parseFloat(whatIfMatch[1].replace(",", "."));
    const demandMW = whatIfMatch[2].toLowerCase() === "gw" ? Math.round(rawNum * 1000) : Math.round(rawNum);
    const cmp = evaluateOrbitalVsTerrestrial(demandMW);
    const reply =
      lang === "tr"
        ? `🧮 What-If Hesaplama (${demandMW.toLocaleString()} MW AI Kümesi):\n• Dünya Şebekesi (PUE ${cmp.terrestrial.assumedPue}): ${cmp.terrestrial.effectiveGridLoadMW} MW yük · ${cmp.terrestrial.annualEnergyTWh} TWh/yıl\n• Soğutma Suyu İhtiyacı: ~${cmp.terrestrial.coolingWaterMillionLitersPerYear} Milyon L/yıl\n• Uzay/Yörünge Alternatifi: ${cmp.orbital.requiredSolarArrayKm2} km² güneş dizisi · 0 L su`
        : `🧮 What-If Simulation (${demandMW.toLocaleString()} MW AI Cluster):\n• Earth Grid (PUE ${cmp.terrestrial.assumedPue}): ${cmp.terrestrial.effectiveGridLoadMW} MW load · ${cmp.terrestrial.annualEnergyTWh} TWh/yr\n• Cooling Water Needed: ~${cmp.terrestrial.coolingWaterMillionLitersPerYear}M L/yr\n• Orbital Alternative: ${cmp.orbital.requiredSolarArrayKm2} km² solar array · 0 L water`;
    return { reply, matchedAssets: [] };
  }

  // 1. Uzay / Yörünge / SBSP soruları
  if (q.includes("uzay") || q.includes("space") || q.includes("yörünge") || q.includes("orbit") || q.includes("sbsp") || q.includes("lunar") || q.includes("ay")) {
    const spaceNodes = allAssets.filter((a) => a.category === "space_energy");
    const cmp = evaluateOrbitalVsTerrestrial(250);
    const reply =
      lang === "tr"
        ? `🛰️ Uzay & Yörünge AI Enerji Özeti (${spaceNodes.length} düğüm · ${balance.spaceOrbitalCapacityMW.toLocaleString()} MW):\n• Kesintisiz Güneş: Yörüngede 1,361 W/m² ışınım (%96 verim) ve 0 L su tüketimi.\n• 250 MW AI Kümesi Kıyaslaması: Dünya'da yılda ~${cmp.terrestrial.coolingWaterMillionLitersPerYear}M L soğutma suyu gerekirken, uzayda ${cmp.orbital.requiredSolarArrayKm2} km² panel yeterlidir.`
        : `🛰️ Space & Orbital AI Energy (${spaceNodes.length} nodes · ${balance.spaceOrbitalCapacityMW.toLocaleString()} MW):\n• Continuous Solar: 1,361 W/m² irradiance (96% capacity factor) with 0 L cooling water.\n• 250 MW AI Cluster: Earth requires ~${cmp.terrestrial.coolingWaterMillionLitersPerYear}M L/yr water vs ${cmp.orbital.requiredSolarArrayKm2} km² orbital array.`;
    return { reply, matchedAssets: spaceNodes.slice(0, 4) };
  }

  // 2. Anomali / Su stresi soruları
  if (q.includes("anomali") || q.includes("anomaly") || q.includes("risk") || q.includes("su stresi") || q.includes("water stress") || q.includes("soğutma") || q.includes("cooling")) {
    const topAlerts = anomalies.slice(0, 3);
    const lines = topAlerts
      .map((a) => `• ${a.assetName} (${a.country}) — ${lang === "tr" ? "Yüksek su stresi" : "High water stress"}`)
      .join("\n");
    const reply =
      lang === "tr"
        ? `⚠️ Soğutma Suyu Riski Taşıyan AI Merkezleri (${anomalies.length} tesis):\n${lines || "• Kritik su riski tespit edilmedi."}\n• Öneri: Kapalı devre soğutma veya kıyı/yörünge yük kaydırma.`
        : `⚠️ AI Datacenters with Water Stress Risk (${anomalies.length} sites):\n${lines || "• No critical water stress detected."}\n• Tip: Shift to closed-loop cooling or coastal/orbital nodes.`;
    const matched = allAssets.filter((a) => topAlerts.some((t) => t.assetId === a.id));
    return { reply, matchedAssets: matched };
  }

  // 3. Genel denge / kapasite / yapay zeka yükü soruları
  if (q.includes("denge") || q.includes("balance") || q.includes("toplam") || q.includes("total") || q.includes("veri merkezi") || q.includes("datacenter") || q.includes("ai")) {
    const reply =
      lang === "tr"
        ? `⚡ Dünya + Uzay AI Enerji Dengesi:\n• Dünya Elektrik Kapasitesi: ${(balance.earthTotalCapacityMW / 1000).toFixed(1)} GW (Taban Yük: ${(balance.earthBaseloadMW / 1000).toFixed(1)} GW)\n• AI Veri Merkezi Yükü: ${balance.aiDatacenterLoadMW.toLocaleString()} MW (Yıllık ~${balance.aiDatacenterEstimatedAnnualTWh} TWh)\n• Uzay/Yörünge Planlı Güç: ${balance.spaceOrbitalCapacityMW.toLocaleString()} MW`
        : `⚡ Earth + Space AI Energy Balance:\n• Earth Power Capacity: ${(balance.earthTotalCapacityMW / 1000).toFixed(1)} GW (Baseload: ${(balance.earthBaseloadMW / 1000).toFixed(1)} GW)\n• AI Datacenter Load: ${balance.aiDatacenterLoadMW.toLocaleString()} MW (~${balance.aiDatacenterEstimatedAnnualTWh} TWh/yr)\n• Space/Orbital Planned: ${balance.spaceOrbitalCapacityMW.toLocaleString()} MW`;
    return { reply, matchedAssets: [] };
  }

  // 4. Doğrudan tesis / ülke / yakıt tipi eşleştirme
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  const scored = allAssets
    .map((asset) => {
      const hay = `${asset.name} ${asset.country} ${asset.type || ""} ${asset.owner || ""} ${(asset.tags || []).join(" ")}`.toLowerCase();
      const score = tokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
      return { asset, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || parseCapacityMW(b.asset) - parseCapacityMW(a.asset))
    .slice(0, 5);

  if (scored.length > 0) {
    const matched = scored.map((s) => s.asset);
    const totalMatchedMW = matched.reduce((acc, a) => acc + parseCapacityMW(a), 0);
    const listText = matched
      .map((a) => `• ${a.flagEmoji || "📍"} ${a.name} (${a.country}) — ${a.capacity || "N/A"} [${a.status}]`)
      .join("\n");
    const reply =
      lang === "tr"
        ? `🔍 "${rawQuery}" için ${matched.length} tesis eşleşti (Toplam: ${totalMatchedMW.toLocaleString()} MW):\n${listText}`
        : `🔍 Matched ${matched.length} facilities for "${rawQuery}" (Total: ${totalMatchedMW.toLocaleString()} MW):\n${listText}`;
    return { reply, matchedAssets: matched };
  }

  const fallback =
    lang === "tr"
      ? `Yerel veri tabanında (${allAssets.length} Dünya + Uzay tesisi) doğrudan eşleşme bulunamadı. Örnek sorgular: "Uzay AI enerji analizi", "Su stresi anomalileri", "Akkuyu", "Türkiye güneş", "Küresel enerji dengesi".`
      : `No direct match in local dataset (${allAssets.length} Earth + Space assets). Try: "Space AI energy", "Water stress anomalies", "Nuclear baseload", or "Global energy balance".`;
  return { reply: fallback, matchedAssets: [] };
}
