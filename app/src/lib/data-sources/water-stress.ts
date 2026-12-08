/**
 * DONA NOVA — WRI Aqueduct Aligned Water Stress & Cooling Risk Estimator
 *
 * Açık kaynak fiziksel su stresi modeli. AI veri merkezleri, nükleer
 * ve termik santraller için soğutma suyu riskini (0–5) hesaplar.
 * Harici API anahtarı gerektirmez; bölgesel enlem/havza kuraklık
 * profillerine göre deterministik risk skoru üretir.
 */

import type { WaterStressData } from "@/types/infrastructure";

const ARID_ZONES: Array<{
  basinId: string;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  stressLevel: WaterStressData["stressLevel"];
  stressLabel: WaterStressData["stressLabel"];
  withdrawalRatio: number;
}> = [
  {
    basinId: "MENA-ARABIAN",
    minLat: 15,
    maxLat: 36,
    minLng: 34,
    maxLng: 60,
    stressLevel: 5,
    stressLabel: "Extremely High",
    withdrawalRatio: 0.92,
  },
  {
    basinId: "US-SOUTHWEST-COLORADO",
    minLat: 31,
    maxLat: 40,
    minLng: -122,
    maxLng: -104,
    stressLevel: 4,
    stressLabel: "Extremely High",
    withdrawalRatio: 0.84,
  },
  {
    basinId: "SOUTH-ASIA-INDUS-GANGES",
    minLat: 20,
    maxLat: 34,
    minLng: 66,
    maxLng: 86,
    stressLevel: 4,
    stressLabel: "Extremely High",
    withdrawalRatio: 0.81,
  },
  {
    basinId: "MEDITERRANEAN-ANATOLIA",
    minLat: 35,
    maxLat: 42,
    minLng: -6,
    maxLng: 42,
    stressLevel: 3,
    stressLabel: "High",
    withdrawalRatio: 0.56,
  },
  {
    basinId: "NORTH-CHINA-PLAIN",
    minLat: 33,
    maxLat: 42,
    minLng: 110,
    maxLng: 122,
    stressLevel: 3,
    stressLabel: "High",
    withdrawalRatio: 0.63,
  },
];

/**
 * Verilen koordinat için WRI Aqueduct uyumlu su stresi tahmini döndürür.
 */
export function estimateWaterStress(lat: number, lng: number): WaterStressData {
  for (const zone of ARID_ZONES) {
    if (lat >= zone.minLat && lat <= zone.maxLat && lng >= zone.minLng && lng <= zone.maxLng) {
      return {
        basinId: zone.basinId,
        stressLevel: zone.stressLevel,
        stressLabel: zone.stressLabel,
        withdrawalRatio: zone.withdrawalRatio,
        year: 2026,
      };
    }
  }

  const absLat = Math.abs(lat);
  if (absLat >= 55) {
    return {
      basinId: "BOREAL-HIGH-LAT",
      stressLevel: 0,
      stressLabel: "Low",
      withdrawalRatio: 0.08,
      year: 2026,
    };
  }

  if (absLat >= 43) {
    return {
      basinId: "TEMPERATE-BASIN",
      stressLevel: 1,
      stressLabel: "Low-Medium",
      withdrawalRatio: 0.22,
      year: 2026,
    };
  }

  return {
    basinId: "SUBTROPICAL-GLOBAL",
    stressLevel: 2,
    stressLabel: "Medium-High",
    withdrawalRatio: 0.38,
    year: 2026,
  };
}
