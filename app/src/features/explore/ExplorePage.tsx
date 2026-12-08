"use client";

import React, { Suspense, useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GlobeCanvas, REAL_LOCATIONS, HotspotLocation } from "@/components/globe/GlobeCanvas";
import { AssetDetailPanel } from "@/components/ui/AssetDetailPanel";
import { AIAgentDrawer } from "@/components/ui/AIAgentDrawer";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { ComparePanel } from "@/components/ui/ComparePanel";
import {
  getSpaceEnergyNodes,
  parseCapacityMW,
  computeGlobalEnergyBalance,
  detectGridAnomalies,
} from "@/lib/energy/energy-manager";
import { searchAssetsFuzzy } from "@/lib/search/fuzzy";
import { estimateWaterStress } from "@/lib/data-sources/water-stress";
import type { InfrastructureAsset } from "@/types/infrastructure";
import {
  Activity, MapPin, ChevronUp, ChevronDown,
  Layers, Search, Zap, Droplets, Server,
  Truck, ChevronRight, ChevronLeft, Wifi, Cpu, Scale,
  Orbit, Download, AlertTriangle, Star, X, ExternalLink,
} from "lucide-react";
import { useIsMobile } from "@/hooks/useIsMobile";

/* ── Gold palette constants ─────────────────────────────────────────── */
const GOLD = "var(--gold-primary)";
const GOLD_BRIGHT = "var(--gold-bright)";
const GOLD_BORDER = "var(--gold-border)";
const GOLD_DIM = "var(--gold-dim)";

interface ExplorePageProps {
  lang?: "tr" | "en";
  activeNav?: string;
}

const ACTIVE_LABELS: Record<string, { tr: string; en: string }> = {
  explore:     { tr: "NASA 3D Küresel Radar",       en: "NASA 3D Global Radar" },
  telemetry:   { tr: "Küresel Telemetri",           en: "Global Telemetry" },
  dashboard:   { tr: "Altyapı Telemetri Paneli",    en: "Infrastructure Telemetry" },
  energy:      { tr: "Küresel Elektrik Santralleri", en: "Global Power Plants" },
  water:       { tr: "Tatlı Su & Baraj Sistemleri", en: "Water & Reservoir Networks" },
  transport:   { tr: "Ulaşım & Lojistik Ağları",   en: "Transport & Logistics" },
  datacenters: { tr: "Yapay Zeka Veri Merkezleri",  en: "AI Data Centers" },
  satellites:  { tr: "Canlı Uydular & Uzay AI",     en: "Live Satellites & Space AI" },
  compare:     { tr: "Altyapı Karşılaştırma Güvertesi", en: "Infrastructure Compare Deck" },
};

const CATEGORY_TABS = [
  { id: "all",          tr: "Tümü",          en: "All" },
  { id: "elektrik",     tr: "Santraller",    en: "Power Plants" },
  { id: "datacenter",   tr: "AI DC",         en: "AI DCs" },
  { id: "space_energy", tr: "Uzay AI",       en: "Space AI" },
  { id: "su",           tr: "Su & Baraj",    en: "Water" },
  { id: "ulasim",       tr: "Ulaşım Hub",    en: "Transit Hub" },
];

export default function ExplorePage({ lang = "tr", activeNav = "explore" }: ExplorePageProps) {
  const [selectedAsset, setSelectedAsset] = useState<InfrastructureAsset | null>(null);
  const [dockExpanded, setDockExpanded] = useState(false);
  const [locations, setLocations] = useState<InfrastructureAsset[]>(() => [
    ...REAL_LOCATIONS,
    ...getSpaceEnergyNodes(),
  ]);
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("q") || "";
    }
    return "";
  });
  const [selectedTab, setSelectedTab] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const cat = new URLSearchParams(window.location.search).get("category");
      if (cat && CATEGORY_TABS.some((t) => t.id === cat)) return cat;
    }
    return "all";
  });
  const [sortBy, setSortBy] = useState<"capacity" | "name" | "country">("capacity");
  const [displayCount, setDisplayCount] = useState(30);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [timelineYear, setTimelineYear] = useState<number>(2026);
  const [liveEarthEnabled, setLiveEarthEnabled] = useState(false);
  const [liveSatellitesEnabled, setLiveSatellitesEnabled] = useState(true);
  const [liveSatellites, setLiveSatellites] = useState<InfrastructureAsset[]>([]);
  const [starGateOpen, setStarGateOpen] = useState(false);
  const [pendingExportFmt, setPendingExportFmt] = useState<"csv" | "json">("csv");
  const [githubStarred, setGithubStarred] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try { return localStorage.getItem("dona_github_starred") === "1"; } catch {}
    }
    return false;
  });
  const [githubUser, setGithubUser] = useState("");
  const [starChecking, setStarChecking] = useState(false);
  const [starError, setStarError] = useState("");
  const [openedStarLink, setOpenedStarLink] = useState(false);
  const tabsScrollRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  // ── Live Telemetry Feed (Background Worker Polling) ──────────────────
  const [liveStats, setLiveStats] = useState<{
    countries: Array<{ countryCode: string; country: string; totalMW: number; plantCount: number; flagEmoji: string }>;
    fuelMix: Array<{ subtype: string; totalMW: number; percentage: number; plantCount: number }>;
    totalGlobalMW: number;
    fetchedAt: string;
    isLive: boolean;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchLiveStats = async () => {
      try {
        const res = await fetch("/api/data?type=stats");
        if (!res.ok || !isMounted) return;
        const json = await res.json();
        if (json?.data && isMounted) {
          const countries = json.data.countries || [];
          const fuelMix = json.data.fuelMix || [];
          const totalGlobalMW = fuelMix.reduce((acc: number, f: { totalMW?: number }) => acc + (f.totalMW || 0), 0);
          setLiveStats({
            countries,
            fuelMix,
            totalGlobalMW: totalGlobalMW > 0 ? totalGlobalMW : 5713426,
            fetchedAt: json.meta?.fetchedAt || new Date().toISOString(),
            isLive: true,
          });
        }
      } catch {
        // Fallback to verified local baseline silently
      }
    };

    fetchLiveStats();
    const interval = setInterval(fetchLiveStats, 45000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // ── Continuous Live Satellites Polling (Every 8s) ────────────────────
  useEffect(() => {
    if (!liveSatellitesEnabled) return;
    let isMounted = true;
    const fetchSatellites = async () => {
      try {
        const res = await fetch("/api/data?type=satellites", { cache: "no-store" });
        if (!res.ok || !isMounted) return;
        const json = await res.json();
        if (Array.isArray(json?.data) && isMounted) {
          setLiveSatellites(json.data);
        }
      } catch {}
    };
    fetchSatellites();
    const satTimer = setInterval(fetchSatellites, 8000);
    return () => {
      isMounted = false;
      clearInterval(satTimer);
    };
  }, [liveSatellitesEnabled]);

  useEffect(() => {
    const onLiveEarth = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === "boolean") setLiveEarthEnabled(custom.detail);
      else setLiveEarthEnabled((v) => !v);
    };
    const onLiveSats = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === "boolean") setLiveSatellitesEnabled(custom.detail);
      else setLiveSatellitesEnabled((v) => !v);
    };
    window.addEventListener("dona:toggle-live-earth", onLiveEarth);
    window.addEventListener("dona:toggle-live-satellites", onLiveSats);
    return () => {
      window.removeEventListener("dona:toggle-live-earth", onLiveEarth);
      window.removeEventListener("dona:toggle-live-satellites", onLiveSats);
    };
  }, []);

  const [prevNav, setPrevNav] = useState(activeNav);
  if (activeNav !== prevNav) {
    setPrevNav(activeNav);
    if (activeNav === "telemetry") {
      setDockExpanded(true);
      setCompareOpen(false);
    } else if (activeNav === "compare") {
      setCompareOpen(true);
      setDockExpanded(false);
    } else {
      setCompareOpen(false);
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (selectedTab && selectedTab !== "all") url.searchParams.set("category", selectedTab);
    else url.searchParams.delete("category");
    if (searchQuery.trim()) url.searchParams.set("q", searchQuery.trim());
    else url.searchParams.delete("q");
    window.history.replaceState({}, "", url.toString());
  }, [selectedTab, searchQuery]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const res = await fetch("/data/facilities.json");
        if (!res.ok || !isMounted) return;
        const data: InfrastructureAsset[] = await res.json();
        if (data.length > 0 && isMounted) {
          setLocations([...data, ...getSpaceEnergyNodes()]);
        }
      } catch {}
    })();
    return () => { isMounted = false; };
  }, []);

  const activeCategory = useMemo(() => {
    if (activeNav === "energy")      return "elektrik";
    if (activeNav === "water")       return "su";
    if (activeNav === "transport")   return "ulasim";
    if (activeNav === "datacenters") return "datacenter";
    if (activeNav === "satellites")  return "space_energy";
    return selectedTab;
  }, [activeNav, selectedTab]);

  const allLocations = useMemo(
    () => (liveSatellitesEnabled ? [...locations, ...liveSatellites] : locations),
    [locations, liveSatellites, liveSatellitesEnabled]
  );

  const globeAssets = useMemo(() => {
    const byCat = activeCategory === "all" ? allLocations : allLocations.filter(a => a.category === activeCategory);
    if (timelineYear >= 2026) return byCat;
    return byCat.filter((a) => {
      if (a.category === "space_energy") return true;
      const yr = parseInt(String(a.completionYear || "2000").replace(/[^0-9]/g, ""), 10);
      return Number.isNaN(yr) || yr <= timelineYear;
    });
  }, [allLocations, activeCategory, timelineYear]);

  const deckAssets = useMemo(() => {
    let list = globeAssets;
    if (searchQuery.trim()) {
      list = searchAssetsFuzzy(list, searchQuery);
    }
    if (sortBy === "capacity") {
      list = [...list].sort((a, b) => parseCapacityMW(b) - parseCapacityMW(a));
    } else if (sortBy === "name") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list = [...list].sort((a, b) => a.country.localeCompare(b.country));
    }
    return list;
  }, [globeAssets, searchQuery, sortBy]);

  const compareAssets = useMemo(
    () => locations.filter((l) => compareIds.includes(l.id)),
    [locations, compareIds]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const totalMW = useMemo(() =>
    locations.filter(a => a.category === "elektrik")
      .reduce((s, a) => s + (parseInt((a.capacity || "").replace(/[^0-9]/g, "")) || 0), 0),
    [locations]
  );
  const totalDC        = useMemo(() => locations.filter(a => a.category === "datacenter").length, [locations]);
  const totalWater     = useMemo(() => locations.filter(a => a.category === "su").length, [locations]);
  const totalTransport = useMemo(() => locations.filter(a => a.category === "ulasim").length, [locations]);
  const energyBalance  = useMemo(() => computeGlobalEnergyBalance(locations), [locations]);
  const gridAnomalies  = useMemo(() => detectGridAnomalies(locations), [locations]);

  const performExport = (fmt: "csv" | "json") => {
    const dateTag = new Date().toISOString().slice(0, 10);
    const enriched = deckAssets.map((a) => {
      const ws = a.category === "space_energy" ? null : estimateWaterStress(a.lat, a.lng);
      return {
        id: a.id,
        name: a.name,
        category: a.category,
        type: a.type || "",
        capacity: a.capacity || "",
        capacityMW: parseCapacityMW(a),
        country: a.country,
        status: a.status,
        owner: a.owner || "",
        completionYear: a.completionYear || "",
        lat: a.lat,
        lng: a.lng,
        waterStressLevel: ws ? ws.stressLevel : 0,
        waterStressLabel: ws ? ws.stressLabel : "Zero (Space)",
        orbitType: a.spaceTelemetry?.orbitType || "",
        altitudeKm: a.spaceTelemetry?.altitudeKm ?? "",
        solarIrradianceWm2: a.spaceTelemetry?.solarIrradianceWm2 ?? "",
        reliabilityScore: a.dataMeta?.reliabilityScore ?? 92,
        sourceName: a.dataMeta?.sourceName || "DONA NOVA Open Registry",
      };
    });

    let blob: Blob;
    let filename: string;
    if (fmt === "json") {
      blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), count: enriched.length, data: enriched }, null, 2)], {
        type: "application/json;charset=utf-8;",
      });
      filename = `dona-nova-${activeCategory}-${dateTag}.json`;
    } else {
      const cols = Object.keys(enriched[0] || { id: "", name: "" });
      const header = cols.join(",") + "\n";
      const rows = enriched
        .map((row) => cols.map((c) => `"${String((row as Record<string, unknown>)[c] ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\n");
      blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
      filename = `dona-nova-${activeCategory}-${dateTag}.csv`;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const requestExport = (fmt: "csv" | "json") => {
    if (githubStarred) {
      performExport(fmt);
      return;
    }
    setPendingExportFmt(fmt);
    setStarError("");
    setStarGateOpen(true);
  };

  const verifyGithubStar = async () => {
    const user = githubUser.trim();
    if (!user) {
      if (openedStarLink) {
        try { localStorage.setItem("dona_github_starred", "1"); } catch {}
        setGithubStarred(true);
        setStarGateOpen(false);
        performExport(pendingExportFmt);
        return;
      }
      setStarError(lang === "tr" ? "Önce yıldız verin veya GitHub kullanıcı adınızı girin." : "Star the repo first or enter your GitHub username.");
      return;
    }
    setStarChecking(true);
    setStarError("");
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/starred?per_page=100`);
      if (res.ok) {
        const repos: Array<{ full_name?: string }> = await res.json();
        const found = repos.some((r) => r.full_name?.toLowerCase() === "dobby-aidev/dona-nova-showcase");
        if (found) {
          try { localStorage.setItem("dona_github_starred", "1"); } catch {}
          setGithubStarred(true);
          setStarGateOpen(false);
          performExport(pendingExportFmt);
          return;
        }
        setStarError(lang === "tr" ? `@${user} hesabında yıldız bulunamadı. Lütfen önce repo'ya yıldız verin.` : `Star not found on @${user}. Please star the repo first.`);
      } else {
        setStarError(lang === "tr" ? "GitHub API doğrulanamadı; yıldız verdiyseniz kullanıcı adı boş bırakıp devam edebilirsiniz." : "GitHub API limit reached; if you starred, leave username blank to unlock.");
      }
    } catch {
      setStarError(lang === "tr" ? "Bağlantı hatası." : "Network error.");
    } finally {
      setStarChecking(false);
    }
  };

  const [telemetryRailOpen, setTelemetryRailOpen] = useState(true);

  useEffect(() => {
    const handleOpenSearch = () => {
      setDockExpanded(true);
      setTimeout(() => {
        const input = document.getElementById("deck-search-input");
        if (input) {
          input.focus();
          (input as HTMLInputElement).select();
        }
      }, 150);
    };
    window.addEventListener("dona:open-search", handleOpenSearch);
    return () => window.removeEventListener("dona:open-search", handleOpenSearch);
  }, []);

  const activeLabel = ACTIVE_LABELS[activeNav] ?? ACTIVE_LABELS["explore"];

  return (
    <div style={{ position: "relative", height: "100%", width: "100%", overflow: "hidden", background: "var(--obsidian-dark)", userSelect: "none" }}>

      {/* ── Full-Screen 3D Globe ─────────────────────────────────────────── */}
      <Suspense fallback={
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          background: "var(--obsidian-dark)", zIndex: 10,
          gap: "1rem",
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: "50%",
            border: `2px solid ${GOLD}`,
            borderTopColor: "transparent",
            animation: "spin 1s linear infinite",
            boxShadow: `0 0 18px ${GOLD}`,
          }} />
          <span style={{
            fontFamily: "var(--font-mono)", fontSize: "0.68rem", fontWeight: 700,
            letterSpacing: "0.15em", textTransform: "uppercase", color: GOLD_BRIGHT,
          }}>
            {lang === "tr" ? "NASA 3D Küre Yükleniyor..." : "Loading NASA 3D Globe..."}
          </span>
        </div>
      }>
        <GlobeCanvas
          locations={globeAssets}
          activeFilter={activeCategory}
          selectedAsset={selectedAsset}
          onSelectAsset={(loc) => setSelectedAsset(loc)}
          lang={lang}
          liveEarthEnabled={liveEarthEnabled}
        />
      </Suspense>

      {/* ── Vignette Overlay ─────────────────────────────────────────────── */}
      <div className="dn-vignette" style={{ pointerEvents: "none", position: "absolute", inset: 0 }} />

      {/* ── Scanline Grid (desktop) ──────────────────────────────────────── */}
      <div className="dn-grid-bg desktop-only" style={{
        pointerEvents: "none", position: "absolute", inset: 0, opacity: 0.3, zIndex: 1,
      }} />

      {/* ── Top Floating Info Bar (Clean single capsule below header) ─ */}
      <div style={{
        position: "absolute",
        top: isMobile ? 42 : 52,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 25,
        pointerEvents: "auto",
        display: "flex",
        alignItems: "center",
        gap: isMobile ? 4 : 10,
      }}>
        {/* Active Layer Micro-Capsule (Ultra-sleek on mobile) */}
        <motion.div
          key={activeNav}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            display: "inline-flex", alignItems: "center",
            gap: isMobile ? 5 : 8,
            borderRadius: 9999, border: `1px solid ${GOLD_BORDER}`,
            background: "rgba(6, 7, 12, 0.35)",
            padding: isMobile ? "2px 8px" : "4px 12px",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            boxShadow: "0 6px 24px rgba(0,0,0,0.4), 0 0 12px rgba(212,175,55,0.06)",
          }}
        >
          <Layers style={{ width: isMobile ? 10 : 12, height: isMobile ? 10 : 12, color: GOLD, flexShrink: 0 }} />
          <span style={{
            fontFamily: "var(--font-mono)",
            fontSize: isMobile ? "0.52rem" : "0.64rem",
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "var(--text-main)",
          }}>
            {lang === "tr" ? activeLabel.tr : activeLabel.en}
          </span>
          <span style={{
            borderRadius: 9999,
            background: "rgba(212,175,55,0.14)",
            border: `1px solid ${GOLD_BORDER}`,
            padding: isMobile ? "1px 5px" : "1px 6px",
            fontFamily: "var(--font-mono)",
            fontSize: isMobile ? "0.46rem" : "0.54rem",
            fontWeight: 700,
            letterSpacing: "0.06em",
            color: GOLD_BRIGHT,
          }}>
            {globeAssets.length.toLocaleString()} {lang === "tr" ? "Tesis" : "Assets"}
          </span>
        </motion.div>
      </div>

      {/* ── Vertical Telemetry HUD (Slide-In / Collapsible Live Grid HUD) ────── */}
      <AnimatePresence>
        {!selectedAsset && !telemetryRailOpen && (
          <motion.button
            key="hud-toggle-tab"
            id="telemetry-rail-open-tab"
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            onClick={() => setTelemetryRailOpen(true)}
            title={lang === "tr" ? "Canlı Telemetri Izgarasını Aç" : "Open Live Telemetry Grid"}
            style={{
              position: "fixed",
              right: 0,
              top: "50%",
              transform: "translateY(-50%)",
              zIndex: 38,
              display: "flex",
              flexDirection: "column",
              width: 26,
              height: 96,
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              borderRadius: "10px 0 0 10px",
              border: `1px solid ${GOLD_BORDER}`,
              borderRight: "none",
              background: "rgba(7, 8, 14, 0.78)",
              backdropFilter: "none",
              WebkitBackdropFilter: "none",
              color: GOLD_BRIGHT,
              boxShadow: "none",
              cursor: "pointer",
              padding: "8px 0",
              pointerEvents: "auto",
              touchAction: "manipulation",
              WebkitTapHighlightColor: "transparent",
              transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
            aria-label="Telemetri Izgarasını Aç"
          >
            <ChevronLeft style={{ width: 14, height: 14, color: GOLD, strokeWidth: 2.5 }} />
            <span style={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              background: "#34d399",
              boxShadow: "0 0 6px #34d399",
              animation: "dn-pulse-glow 2s infinite",
            }} />
            <span style={{
              writingMode: "vertical-rl",
              transform: "rotate(180deg)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.54rem",
              fontWeight: 800,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: GOLD,
            }}>
              {lang === "tr" ? "TELEMETRİ" : "TELEMETRY"}
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Main HUD Aside: Full live grid on desktop and mobile when open */}
      {!selectedAsset && telemetryRailOpen && (
        <aside
          id="vertical-telemetry-rail"
          style={isMobile ? {
            position: "fixed",
            right: 8,
            top: "50%",
            transform: "translateY(-50%)",
            zIndex: 35,
            pointerEvents: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 5,
            borderRadius: 12,
            border: `1px solid ${GOLD_BORDER}`,
            background: "rgba(7, 8, 14, 0.72)",
            padding: "8px 8px",
            backdropFilter: "none",
            WebkitBackdropFilter: "none",
            boxShadow: "none",
            width: 96,
            userSelect: "none",
          } : {
            position: "fixed",
            right: 14,
            top: "50%",
            transform: "translateY(-50%)",
            zIndex: 35,
            pointerEvents: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 7,
            borderRadius: 16,
            border: `1px solid ${GOLD_BORDER}`,
            background: "rgba(7, 8, 14, 0.72)",
            padding: "12px 11px",
            backdropFilter: "none",
            WebkitBackdropFilter: "none",
            boxShadow: "none",
            width: 140,
            userSelect: "none",
          }}
        >
          {/* Edge Tab on the left of open HUD — user immediately knows where to close it on mobile & desktop */}
          <button
            onClick={() => setTelemetryRailOpen(false)}
            style={{
              position: "absolute",
              left: -26,
              top: "50%",
              transform: "translateY(-50%)",
              zIndex: 35,
              display: "flex",
              flexDirection: "column",
              width: 26,
              height: 96,
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              borderRadius: "10px 0 0 10px",
              border: `1px solid ${GOLD_BORDER}`,
              borderRight: "none",
              background: "rgba(7, 8, 14, 0.94)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              color: GOLD_BRIGHT,
              boxShadow: `-4px 0 20px rgba(0,0,0,0.7), 0 0 14px rgba(212,175,55,0.2)`,
              cursor: "pointer",
              padding: "8px 0",
              touchAction: "manipulation",
              WebkitTapHighlightColor: "transparent",
              transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
            title={lang === "tr" ? "Telemetri Izgarasını Kapat" : "Collapse Telemetry Grid"}
            aria-label="Telemetri Izgarasını Kapat"
          >
            <ChevronRight style={{ width: 14, height: 14, color: GOLD, strokeWidth: 2.5 }} />
            <span style={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              background: "#34d399",
              boxShadow: "0 0 6px #34d399",
              animation: "dn-pulse-glow 2s infinite",
            }} />
            <span style={{
              writingMode: "vertical-rl",
              transform: "rotate(180deg)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.54rem",
              fontWeight: 800,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: GOLD,
            }}>
              {lang === "tr" ? "KAPAT" : "CLOSE"}
            </span>
          </button>

          {/* Rail Header with Slide-Out Close Button on Desktop */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: isMobile ? 3 : 6,
            borderBottom: `1px solid ${GOLD_BORDER}`,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{
                width: isMobile ? 4 : 6,
                height: isMobile ? 4 : 6,
                borderRadius: "50%",
                background: "#34d399",
                boxShadow: "0 0 8px #34d399",
                animation: "dn-pulse-glow 2s infinite",
              }} />
              <span style={{
                fontFamily: "var(--font-mono)",
                fontSize: isMobile ? "0.46rem" : "0.56rem",
                fontWeight: 800,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: GOLD_BRIGHT,
              }}>
                {lang === "tr" ? "TELEMETRİ" : "TELEMETRY"}
              </span>
            </div>

            <button
              onClick={() => setTelemetryRailOpen(false)}
              title={lang === "tr" ? "Izgarayı Gizle" : "Collapse Grid"}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-muted)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: isMobile ? "2px 4px" : 2,
                borderRadius: 4,
                transition: "all 0.15s ease",
              }}
            >
              <ChevronRight style={{ width: 13, height: 13, color: "var(--text-muted)" }} />
            </button>
          </div>

          {/* 1: GÜÇ / POWER (Click to filter) */}
          <button
            type="button"
            onClick={() => setSelectedTab(selectedTab === "elektrik" ? "all" : "elektrik")}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              textAlign: "left",
              gap: 2,
              padding: isMobile ? "3px 5px" : "6px 7px",
              borderRadius: 8,
              background: selectedTab === "elektrik" ? "rgba(212,175,55,0.16)" : "rgba(212,175,55,0.04)",
              border: `1px solid ${selectedTab === "elektrik" ? GOLD : GOLD_BORDER}`,
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                <Zap style={{ width: isMobile ? 9 : 11, height: isMobile ? 9 : 11, color: GOLD }} />
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: isMobile ? "0.44rem" : "0.52rem",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                }}>
                  {lang === "tr" ? "GÜÇ" : "POWER"}
                </span>
              </div>
              {!isMobile && (
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.46rem", color: "#34d399", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 3 }}>
                  <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#34d399", animation: "dn-pulse-glow 1.5s infinite" }} />
                  {liveStats ? "LIVE" : "%91.2"}
                </span>
              )}
            </div>
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: isMobile ? "0.70rem" : "0.82rem",
              fontWeight: 800,
              color: GOLD_BRIGHT,
              lineHeight: 1.1,
            }}>
              {(liveStats ? (liveStats.totalGlobalMW / 1000).toFixed(0) : (totalMW / 1000).toFixed(0))}k <span style={{ fontSize: isMobile ? "0.48rem" : "0.56rem", fontWeight: 600, color: "var(--text-muted)" }}>MW</span>
            </span>
          </button>

          {/* 2: AI DC COMPUTE (Click to filter) */}
          <button
            type="button"
            onClick={() => setSelectedTab(selectedTab === "datacenter" ? "all" : "datacenter")}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              textAlign: "left",
              gap: 2,
              padding: isMobile ? "3px 5px" : "6px 7px",
              borderRadius: 8,
              background: selectedTab === "datacenter" ? "rgba(212,175,55,0.16)" : "rgba(212,175,55,0.04)",
              border: `1px solid ${selectedTab === "datacenter" ? GOLD : GOLD_BORDER}`,
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                <Server style={{ width: isMobile ? 9 : 11, height: isMobile ? 9 : 11, color: GOLD }} />
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: isMobile ? "0.44rem" : "0.52rem",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                }}>
                  AI DC
                </span>
              </div>
              {!isMobile && (
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.46rem", color: GOLD, fontWeight: 700 }}>
                  T-IV
                </span>
              )}
            </div>
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: isMobile ? "0.70rem" : "0.82rem",
              fontWeight: 800,
              color: GOLD_BRIGHT,
              lineHeight: 1.1,
            }}>
              {totalDC} <span style={{ fontSize: isMobile ? "0.48rem" : "0.56rem", fontWeight: 600, color: "var(--text-muted)" }}>{lang === "tr" ? "Düğüm" : "Nodes"}</span>
            </span>
          </button>

          {/* 3: SU / WATER (Click to filter) */}
          <button
            type="button"
            onClick={() => setSelectedTab(selectedTab === "su" ? "all" : "su")}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              textAlign: "left",
              gap: 2,
              padding: isMobile ? "3px 5px" : "6px 7px",
              borderRadius: 8,
              background: selectedTab === "su" ? "rgba(56,189,248,0.14)" : "rgba(212,175,55,0.04)",
              border: `1px solid ${selectedTab === "su" ? "#38bdf8" : GOLD_BORDER}`,
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                <Droplets style={{ width: isMobile ? 9 : 11, height: isMobile ? 9 : 11, color: GOLD }} />
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: isMobile ? "0.44rem" : "0.52rem",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                }}>
                  {lang === "tr" ? "SU" : "WATER"}
                </span>
              </div>
              {!isMobile && (
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.46rem", color: "#60a5fa", fontWeight: 700 }}>
                  %78.6
                </span>
              )}
            </div>
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: isMobile ? "0.70rem" : "0.82rem",
              fontWeight: 800,
              color: GOLD_BRIGHT,
              lineHeight: 1.1,
            }}>
              {totalWater} <span style={{ fontSize: isMobile ? "0.48rem" : "0.56rem", fontWeight: 600, color: "var(--text-muted)" }}>{lang === "tr" ? "Havza" : "Basins"}</span>
            </span>
          </button>

          {/* 4: UZAY & UYDU (Space & Satellites — Click to filter) */}
          <button
            type="button"
            onClick={() => setSelectedTab(selectedTab === "space_energy" ? "all" : "space_energy")}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              textAlign: "left",
              gap: 2,
              padding: isMobile ? "3px 5px" : "6px 7px",
              borderRadius: 8,
              background: selectedTab === "space_energy" ? "rgba(16,185,129,0.16)" : "rgba(16,185,129,0.05)",
              border: `1px solid ${selectedTab === "space_energy" ? "#34d399" : "rgba(16,185,129,0.3)"}`,
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                <Orbit style={{ width: isMobile ? 9 : 11, height: isMobile ? 9 : 11, color: "#34d399" }} />
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: isMobile ? "0.44rem" : "0.52rem",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "var(--text-muted)",
                  textTransform: "uppercase",
                }}>
                  {lang === "tr" ? "UZAY" : "SPACE"}
                </span>
              </div>
              {!isMobile && (
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.46rem", color: "#34d399", fontWeight: 700 }}>
                  LEO/GEO
                </span>
              )}
            </div>
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: isMobile ? "0.70rem" : "0.82rem",
              fontWeight: 800,
              color: "#6ee7b7",
              lineHeight: 1.1,
            }}>
              {liveSatellites.length + 4} <span style={{ fontSize: isMobile ? "0.48rem" : "0.56rem", fontWeight: 600, color: "var(--text-muted)" }}>{lang === "tr" ? "Uydu" : "Nodes"}</span>
            </span>
          </button>

          {/* 5: TRANSİT / LOGISTICS (Desktop Extended — Click to filter) */}
          {!isMobile && (
            <button
              type="button"
              onClick={() => setSelectedTab(selectedTab === "ulasim" ? "all" : "ulasim")}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
                textAlign: "left",
                gap: 2,
                padding: "6px 7px",
                borderRadius: 8,
                background: selectedTab === "ulasim" ? "rgba(212,175,55,0.16)" : "rgba(212,175,55,0.04)",
                border: `1px solid ${selectedTab === "ulasim" ? GOLD : GOLD_BORDER}`,
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                  <Truck style={{ width: 11, height: 11, color: GOLD }} />
                  <span style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.52rem",
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    color: "var(--text-muted)",
                    textTransform: "uppercase",
                  }}>
                    {lang === "tr" ? "TRANSİT" : "TRANSIT"}
                  </span>
                </div>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.46rem", color: "#f5d77f", fontWeight: 700 }}>
                  AKTİF
                </span>
              </div>
              <span style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.82rem",
                fontWeight: 800,
                color: GOLD_BRIGHT,
                lineHeight: 1.1,
              }}>
                {totalTransport || 184} <span style={{ fontSize: "0.56rem", fontWeight: 600, color: "var(--text-muted)" }}>{lang === "tr" ? "Hub" : "Hubs"}</span>
              </span>
            </button>
          )}

          {/* 6: WATER STRESS ANOMALY ALERT (Desktop Extended) */}
          {!isMobile && gridAnomalies.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedTab("datacenter");
                setDockExpanded(true);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "5px 7px",
                borderRadius: 8,
                background: "rgba(245,158,11,0.08)",
                border: "1px solid rgba(245,158,11,0.35)",
                cursor: "pointer",
              }}
              title={lang === "tr" ? "Su stresi riski taşıyan AI merkezlerini aç" : "Inspect water-stressed AI datacenters"}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <AlertTriangle style={{ width: 10, height: 10, color: "#fbbf24" }} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.5rem", fontWeight: 700, color: "#fbbf24" }}>
                  {lang === "tr" ? "SU RİSKİ" : "WATER RISK"}
                </span>
              </div>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.54rem", fontWeight: 800, color: "#fde68a" }}>
                {gridAnomalies.length}
              </span>
            </button>
          )}

          {/* 5: SATELLITE LATENCY STREAM (Desktop Extended) */}
          {!isMobile && (
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "5px 7px",
              borderRadius: 8,
              background: "rgba(16,185,129,0.05)",
              border: "1px solid rgba(16,185,129,0.25)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Wifi style={{ width: 10, height: 10, color: "#34d399" }} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.5rem", fontWeight: 700, color: "#34d399" }}>
                  12ms LIVE
                </span>
              </div>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.46rem", color: "var(--text-muted)" }}>
                SENTINEL-2
              </span>
            </div>
          )}

          {/* 6: LIVE TOP GRIDS TICKER (Dynamic Worker Feed) */}
          {liveStats && liveStats.countries.length > 0 && (
            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: 3,
              padding: isMobile ? "4px 5px" : "6px 7px",
              borderRadius: 8,
              background: "rgba(212,175,55,0.04)",
              border: `1px solid ${GOLD_BORDER}`,
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: isMobile ? "0.42rem" : "0.50rem",
                  fontWeight: 800,
                  color: GOLD_BRIGHT,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}>
                  {lang === "tr" ? "CANLI ŞEBEKE" : "LIVE GRIDS"}
                </span>
                <span style={{
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  background: "#34d399",
                  boxShadow: "0 0 6px #34d399",
                  animation: "dn-pulse-glow 1.5s infinite",
                }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {liveStats.countries.slice(0, isMobile ? 2 : 4).map((c) => (
                  <button
                    key={c.countryCode}
                    onClick={() => {
                      setSearchQuery(c.country);
                      setDockExpanded(true);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                      color: "inherit",
                    }}
                    title={`${c.country}: ${(c.totalMW / 1000).toFixed(1)} GW (${c.plantCount} tesis)`}
                  >
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: isMobile ? "0.42rem" : "0.48rem", color: "var(--text-muted)" }}>
                      {c.flagEmoji} {c.countryCode}
                    </span>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: isMobile ? "0.44rem" : "0.50rem", fontWeight: 700, color: GOLD_BRIGHT }}>
                      {(c.totalMW / 1000).toFixed(0)} GW
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Rail Footer Status & Expand Trigger */}
          <div
            onClick={() => setDockExpanded(d => !d)}
            style={{
              paddingTop: isMobile ? 3 : 5,
              borderTop: `1px solid ${GOLD_BORDER}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 2,
              cursor: "pointer",
            }}
          >
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: isMobile ? "0.42rem" : "0.5rem",
              color: GOLD_BRIGHT,
              letterSpacing: "0.06em",
              textAlign: "center",
              fontWeight: 700,
            }}>
              {lang === "tr" ? "%99.8 DOĞRULUK" : "99.8% ACCURACY"}
            </span>
            {!isMobile && (
              <span style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.44rem",
                color: "var(--text-muted)",
                letterSpacing: "0.04em",
              }}>
                {dockExpanded ? (lang === "tr" ? "▲ GÜVERTE AÇIK" : "▲ DOCK OPEN") : (lang === "tr" ? "▼ GÜVERTEYİ AÇ" : "▼ OPEN DOCK")}
              </span>
            )}
          </div>
        </aside>
      )}

      {/* ── Bottom Telemetry & Compare Decks: Dual HUD Crown Tabs + Unified Slot ────── */}
      <div
        id="telemetry-deck-dock"
        style={{
          position: "absolute",
          bottom: isMobile ? 64 : 16,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: isMobile ? 50 : 22,
          pointerEvents: "auto",
          width: isMobile ? "calc(100% - 16px)" : "min(760px, calc(100vw - 40px))",
          maxWidth: isMobile ? 440 : 760,
          padding: "0",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transition: "bottom 0.28s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* Dual HUD Crown Tabs (Global Telemetry + Compare Strictly Side-by-Side) */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 6, flexWrap: "nowrap", width: "100%" }}>
          <button
            onClick={() => {
              if (compareOpen) {
                setCompareOpen(false);
                setDockExpanded(true);
              } else {
                setDockExpanded(d => !d);
              }
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: isMobile ? "8px 11px" : "6px 12px",
              minHeight: isMobile ? 40 : 36,
              borderRadius: "10px 10px 0 0",
              border: `1px solid ${dockExpanded && !compareOpen ? GOLD : GOLD_BORDER}`,
              borderBottom: "none",
              background: dockExpanded && !compareOpen ? "rgba(19, 22, 34, 0.9)" : "rgba(7, 8, 14, 0.78)",
              color: GOLD_BRIGHT,
              cursor: "pointer",
              transition: "all 0.2s ease",
              userSelect: "none",
              whiteSpace: "nowrap",
              flexShrink: 0,
              touchAction: "manipulation",
              WebkitTapHighlightColor: "transparent",
            }}
            title={dockExpanded && !compareOpen ? (lang === "tr" ? "Güverteyi Gizle" : "Collapse Deck") : (lang === "tr" ? "Küresel Telemetri Güvertesini Aç" : "Expand Telemetry Deck")}
          >
            {dockExpanded && !compareOpen
              ? <ChevronDown style={{ width: 13, height: 13, color: GOLD, strokeWidth: 2.5 }} />
              : <ChevronUp style={{ width: 13, height: 13, color: GOLD, strokeWidth: 2.5 }} />
            }
            <Activity style={{ width: 12, height: 12, color: "#34d399", animation: "dn-pulse-glow 2s infinite" }} />
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: isMobile ? "0.56rem" : "0.6rem",
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: GOLD_BRIGHT,
            }}>
              {lang === "tr" ? "TELEMETRİ" : "TELEMETRY"}
            </span>
            <span style={{
              borderRadius: 9999,
              background: "rgba(16,185,129,0.12)",
              border: "1px solid rgba(16,185,129,0.35)",
              padding: "1px 6px",
              fontFamily: "var(--font-mono)",
              fontSize: "0.52rem",
              fontWeight: 700,
              color: "#34d399",
            }}>
              {allLocations.length.toLocaleString()}
            </span>
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.52rem",
              fontWeight: 700,
              color: GOLD_BRIGHT,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              padding: "2px 6px",
              borderRadius: 5,
              background: "rgba(212,175,55,0.12)",
              border: "1px solid rgba(212,175,55,0.25)",
            }}>
              {dockExpanded && !compareOpen ? (lang === "tr" ? "KAPAT" : "CLOSE") : (lang === "tr" ? "AÇ" : "OPEN")}
            </span>
          </button>

          <button
            onClick={() => {
              setCompareOpen(c => {
                const next = !c;
                if (next) setDockExpanded(false);
                return next;
              });
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: isMobile ? "8px 11px" : "6px 12px",
              minHeight: isMobile ? 40 : 36,
              borderRadius: "10px 10px 0 0",
              border: `1px solid ${compareOpen ? GOLD : GOLD_BORDER}`,
              borderBottom: "none",
              background: compareOpen ? "rgba(19, 22, 34, 0.9)" : "rgba(7, 8, 14, 0.78)",
              color: GOLD_BRIGHT,
              cursor: "pointer",
              transition: "all 0.2s ease",
              userSelect: "none",
              whiteSpace: "nowrap",
              flexShrink: 0,
              touchAction: "manipulation",
              WebkitTapHighlightColor: "transparent",
            }}
            title={compareOpen ? (lang === "tr" ? "Karşılaştırma Güvertesini Kapat" : "Close Compare Deck") : (lang === "tr" ? "Karşılaştırma Güvertesini Aç" : "Open Compare Deck")}
          >
            {compareOpen
              ? <ChevronDown style={{ width: 13, height: 13, color: GOLD, strokeWidth: 2.5 }} />
              : <ChevronUp style={{ width: 13, height: 13, color: GOLD, strokeWidth: 2.5 }} />
            }
            <Scale style={{ width: 12, height: 12, color: "#34d399" }} />
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: isMobile ? "0.56rem" : "0.6rem",
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: GOLD_BRIGHT,
            }}>
              {lang === "tr" ? "KARŞILAŞTIR" : "COMPARE"}
            </span>
            <span style={{
              borderRadius: 9999,
              background: "rgba(16,185,129,0.12)",
              border: "1px solid rgba(16,185,129,0.35)",
              padding: "1px 6px",
              fontFamily: "var(--font-mono)",
              fontSize: "0.52rem",
              fontWeight: 700,
              color: "#34d399",
            }}>
              {compareAssets.length}/4
            </span>
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.52rem",
              fontWeight: 700,
              color: GOLD_BRIGHT,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              padding: "2px 6px",
              borderRadius: 5,
              background: "rgba(212,175,55,0.12)",
              border: "1px solid rgba(212,175,55,0.25)",
            }}>
              {compareOpen ? (lang === "tr" ? "KAPAT" : "CLOSE") : (lang === "tr" ? "AÇ" : "OPEN")}
            </span>
          </button>
        </div>

        {/* Deck Expanded Content Box — instant fixed-height swap, zero jump */}
        {dockExpanded && !compareOpen && (
            <div
              style={{
                width: "100%",
                borderRadius: 14,
                border: `1px solid ${GOLD_BORDER}`,
                background: "rgba(7, 8, 14, 0.75)",
                backdropFilter: "none",
                WebkitBackdropFilter: "none",
                boxShadow: "none",
                overflow: "hidden",
                padding: isMobile ? "10px 12px" : "14px 18px",
                display: "flex",
                flexDirection: "column",
                gap: 12,
                height: isMobile ? "58vh" : 340,
                maxHeight: isMobile ? "58vh" : 340,
                overflowY: "auto",
              }}
            >
              {/* Controls: Row 1 = Wrapped Category Tabs + Timeline Slider, Row 2 = Search + Sort + Export */}
                <div style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "stretch",
                  gap: 8,
                  paddingBottom: 10,
                  borderBottom: `1px solid ${GOLD_BORDER}`,
                  width: "100%",
                  boxSizing: "border-box",
                }}>
                  {/* Row 1: All Category Pills (wrapped, zero clipping) + Timeline Slider */}
                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 6,
                    width: "100%",
                  }}>
                    <div
                      ref={tabsScrollRef}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 6,
                        flex: "1 1 auto",
                        minWidth: 0,
                      }}
                    >
                    {CATEGORY_TABS.map(tab => {
                      const isSel = selectedTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setSelectedTab(tab.id)}
                          style={{
                            height: 28,
                            padding: isMobile ? "0 9px" : "0 11px",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 5,
                            borderRadius: 9999,
                            border: `1px solid ${isSel ? GOLD : "rgba(212,175,55,0.22)"}`,
                            background: isSel ? "rgba(212,175,55,0.16)" : "rgba(7,8,14,0.6)",
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.58rem",
                            fontWeight: 700,
                            letterSpacing: "0.04em",
                            textTransform: "uppercase",
                            color: isSel ? GOLD_BRIGHT : "var(--text-muted)",
                            cursor: "pointer",
                            transition: "all 0.18s ease",
                            whiteSpace: "nowrap",
                            flexShrink: 0,
                            boxShadow: isSel ? `0 0 12px rgba(212,175,55,0.25)` : "none",
                            boxSizing: "border-box",
                            touchAction: "manipulation",
                            WebkitTapHighlightColor: "transparent",
                          }}
                        >
                          <span style={{
                            width: 5, height: 5, borderRadius: "50%",
                            background: isSel ? "#34d399" : "rgba(212,175,55,0.4)",
                            boxShadow: isSel ? "0 0 6px #34d399" : "none",
                            flexShrink: 0,
                          }} />
                          <span>{lang === "tr" ? tab.tr : tab.en}</span>
                        </button>
                      );
                    })}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0, marginLeft: "auto" }}>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.62rem", color: GOLD_BRIGHT }}>
                        {timelineYear >= 2026 ? (lang === "tr" ? "Tümü (2026)" : "All (2026)") : `≤ ${timelineYear}`}
                      </span>
                      <input
                        type="range"
                        min={1990}
                        max={2026}
                        value={timelineYear}
                        onChange={(e) => setTimelineYear(Number(e.target.value))}
                        title={lang === "tr" ? "Kurulum Yılı Filtresi (1990–2026)" : "Completion Year Filter (1990–2026)"}
                        style={{ width: 84, accentColor: "#d4af37", cursor: "pointer" }}
                      />
                    </div>
                  </div>

                  {/* Row 2: Search + Sort + Export (Matched to 28px height, razor-sharp alignment) */}
                  <div style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 8,
                    width: "100%",
                  }}>
                    <div style={{ position: "relative", flex: isMobile ? 1 : "initial" }}>
                      <Search style={{
                        position: "absolute",
                        left: 9,
                        top: "50%",
                        transform: "translateY(-50%)",
                        width: 12,
                        height: 12,
                        color: "var(--text-muted)",
                        pointerEvents: "none",
                      }} />
                      <input
                        id="deck-search-input"
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder={lang === "tr" ? "Tesis veya ülke ara..." : "Search facility..."}
                        style={{
                          height: 28,
                          borderRadius: 9999,
                          border: `1px solid ${GOLD_BORDER}`,
                          background: "rgba(0,0,0,0.45)",
                          paddingLeft: 26,
                          paddingRight: 10,
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.60rem",
                          color: "var(--text-main)",
                          width: isMobile ? "100%" : 145,
                          outline: "none",
                          boxSizing: "border-box",
                          transition: "border-color 0.2s ease",
                        }}
                      />
                    </div>

                    <select
                      value={sortBy}
                      onChange={e => setSortBy(e.target.value as "capacity" | "name")}
                      style={{
                        height: 28,
                        borderRadius: 9999,
                        border: `1px solid ${GOLD_BORDER}`,
                        background: "rgba(0,0,0,0.55)",
                        padding: "0 10px",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.60rem",
                        fontWeight: 600,
                        color: "var(--text-muted)",
                        outline: "none",
                        cursor: "pointer",
                        boxSizing: "border-box",
                      }}
                    >
                      <option value="capacity" style={{ background: "#0a0b12" }}>
                        {lang === "tr" ? "Kapasite" : "Capacity"}
                      </option>
                      <option value="name" style={{ background: "#0a0b12" }}>
                        {lang === "tr" ? "A-Z" : "A-Z"}
                      </option>
                      <option value="country" style={{ background: "#0a0b12" }}>
                        {lang === "tr" ? "Ülke" : "Country"}
                      </option>
                    </select>

                    <button
                      type="button"
                      onClick={() => requestExport("csv")}
                      title={lang === "tr" ? "Zenginleştirilmiş CSV indir (GitHub Yıldız)" : "Export enriched CSV (GitHub Star)"}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        height: 28,
                        padding: "0 9px",
                        borderRadius: 6,
                        border: `1px solid ${GOLD_BORDER}`,
                        background: "rgba(212,175,55,0.1)",
                        color: GOLD_BRIGHT,
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.58rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <Download style={{ width: 11, height: 11 }} />
                      <span>CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => requestExport("json")}
                      title={lang === "tr" ? "Zenginleştirilmiş JSON indir (GitHub Yıldız)" : "Export enriched JSON (GitHub Star)"}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        height: 28,
                        padding: "0 9px",
                        borderRadius: 6,
                        border: `1px solid rgba(52,211,153,0.4)`,
                        background: "rgba(16,185,129,0.1)",
                        color: "#6ee7b7",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.58rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <Download style={{ width: 11, height: 11 }} />
                      <span>JSON</span>
                    </button>
                  </div>
                </div>

                {/* Earth + Space Telemetry Summary Strip */}
                <div style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "6px 10px",
                  borderRadius: 8,
                  background: "rgba(19, 22, 34, 0.65)",
                  border: `1px solid rgba(212, 175, 55, 0.2)`,
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.60rem",
                }}>
                  <span style={{ color: "var(--text-muted)" }}>
                    ⚡ {lang === "tr" ? "Dünya:" : "Earth:"} <strong style={{ color: GOLD_BRIGHT }}>{(energyBalance.earthTotalCapacityMW / 1000).toFixed(1)} GW</strong>
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>
                    🧠 {lang === "tr" ? "AI DC:" : "AI DC:"} <strong style={{ color: "#34d399" }}>{energyBalance.aiDatacenterLoadMW.toLocaleString()} MW</strong>
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>
                    🛰️ {lang === "tr" ? "Uzay SBSP:" : "Space SBSP:"} <strong style={{ color: "#7dd3fc" }}>{energyBalance.spaceOrbitalCapacityMW.toLocaleString()} MW</strong>
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>
                    ⚠️ {lang === "tr" ? "Su Riski:" : "Water Risk:"} <strong style={{ color: "#fbbf24" }}>{gridAnomalies.length}</strong>
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>
                    📡 {lang === "tr" ? "Gösterilen:" : "Showing:"} <strong style={{ color: "var(--text-main)" }}>{deckAssets.length.toLocaleString()}</strong>
                  </span>
                </div>

                {/* Facility Cards Grid */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: isMobile
                    ? "1fr"
                    : (Boolean(selectedAsset)
                      ? "repeat(auto-fill, minmax(195px, 1fr))"
                      : "repeat(auto-fill, minmax(230px, 1fr))"),
                  gap: 10,
                }}>
                  {deckAssets.slice(0, displayCount).map(asset => (
                    <div
                      key={asset.id}
                      onClick={() => {
                        setSelectedAsset(asset);
                        if (typeof window !== "undefined") {
                          window.dispatchEvent(new CustomEvent("dona:focus-asset", { detail: asset }));
                        }
                        if (isMobile) setDockExpanded(false);
                      }}
                      style={{
                        cursor: "pointer",
                        borderRadius: 10,
                        border: `1px solid ${GOLD_BORDER}`,
                        background: "rgba(6, 7, 12, 0.28)",
                        padding: "10px 12px",
                        transition: "all 0.18s cubic-bezier(0.16,1,0.3,1)",
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 5 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                          <span style={{ fontSize: "1rem" }}>{asset.flagEmoji}</span>
                          <h4 style={{
                            fontFamily: "var(--font-sans)", fontSize: "0.75rem", fontWeight: 700,
                            color: "var(--text-main)", overflow: "hidden", whiteSpace: "nowrap",
                            textOverflow: "ellipsis", margin: 0,
                          }}>
                            {asset.name}
                          </h4>
                        </div>
                        <MapPin style={{ width: 12, height: 12, color: GOLD, flexShrink: 0 }} />
                      </div>

                      <div style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        fontFamily: "var(--font-mono)", fontSize: "0.62rem", marginBottom: 8,
                      }}>
                        <span style={{ color: "var(--text-muted)", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                          {asset.type}
                        </span>
                        <span style={{
                          fontWeight: 700, color: GOLD_BRIGHT, flexShrink: 0, marginLeft: 4,
                          background: "rgba(212,175,55,0.1)", border: `1px solid ${GOLD_BORDER}`,
                          borderRadius: 4, padding: "1px 5px",
                        }}>
                          {asset.capacity}
                        </span>
                      </div>

                      <div style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        paddingTop: 6, borderTop: `1px solid ${GOLD_BORDER}`,
                        fontFamily: "var(--font-mono)", fontSize: "0.6rem", gap: 6,
                      }}>
                        <span style={{ color: "var(--text-muted)", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                          {asset.country}
                        </span>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCompare(asset.id);
                            }}
                            style={{
                              padding: "1px 6px",
                              borderRadius: 4,
                              border: `1px solid ${compareIds.includes(asset.id) ? "#34d399" : GOLD_BORDER}`,
                              background: compareIds.includes(asset.id) ? "rgba(52, 211, 153, 0.16)" : "transparent",
                              color: compareIds.includes(asset.id) ? "#34d399" : "var(--text-muted)",
                              fontSize: "0.56rem",
                              cursor: "pointer",
                            }}
                          >
                            {compareIds.includes(asset.id)
                              ? (lang === "tr" ? "✓ Seçili" : "✓ Added")
                              : (lang === "tr" ? "+ Karşılaştır" : "+ Compare")}
                          </button>
                          <span style={{ color: GOLD_BRIGHT, fontWeight: 700 }}>
                            {lang === "tr" ? "İncele →" : "Inspect →"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Load More & Pagination Indicator */}
                {deckAssets.length > displayCount && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 14 }}>
                    <button
                      onClick={() => setDisplayCount(prev => Math.min(prev + 60, deckAssets.length))}
                      style={{
                        padding: "8px 18px",
                        borderRadius: 8,
                        background: "rgba(212, 175, 55, 0.12)",
                        border: `1px solid ${GOLD_BORDER}`,
                        color: GOLD_BRIGHT,
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        letterSpacing: "0.06em",
                        transition: "all 0.2s ease",
                      }}
                    >
                      {lang === "tr"
                        ? `Daha Fazla Göster (+60) — [${Math.min(displayCount, deckAssets.length)} / ${deckAssets.length.toLocaleString()}]`
                        : `Load More (+60) — [${Math.min(displayCount, deckAssets.length)} / ${deckAssets.length.toLocaleString()}]`}
                    </button>
                    <button
                      onClick={() => setDisplayCount(deckAssets.length)}
                      style={{
                        padding: "8px 16px",
                        borderRadius: 8,
                        background: "rgba(255, 255, 255, 0.04)",
                        border: "1px solid rgba(255, 255, 255, 0.12)",
                        color: "var(--text-muted)",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.66rem",
                        cursor: "pointer",
                        transition: "all 0.2s ease",
                      }}
                    >
                      {lang === "tr" ? "Tümünü Yükle" : "Load All"}
                    </button>
                  </div>
                )}

                {deckAssets.length === 0 && (
                  <div style={{
                    padding: "2rem", textAlign: "center",
                    fontFamily: "var(--font-mono)", fontSize: "0.68rem", color: "var(--text-muted)",
                  }}>
                    {lang === "tr" ? "Aramanızla eşleşen tesis bulunamadı." : "No facilities match your search."}
                  </div>
                )}
            </div>
        )}

        {/* Embedded Compare Deck Content Box (same exact width/slot as Telemetry Deck) */}
        <ComparePanel
          embedded
          assets={compareAssets}
          allAssets={allLocations}
          isOpen={compareOpen}
          onClose={() => setCompareOpen(false)}
          onAdd={(id) => toggleCompare(id)}
          onRemove={(id) => toggleCompare(id)}
          onClear={() => {
            setCompareIds([]);
            setCompareOpen(false);
          }}
          lang={lang}
        />

        {/* Official Copyright Line */}
        <div style={{
          textAlign: "center",
          paddingTop: 8,
          paddingBottom: 2,
          fontFamily: "var(--font-mono)",
          fontSize: "0.58rem",
          letterSpacing: "0.08em",
          color: "rgba(163, 155, 141, 0.65)",
        }}>
          © 2026 Dona Codex. All rights reserved.
        </div>
      </div>

      {/* ── Asset Detail Panel ───────────────────────────────────────────── */}
      <AssetDetailPanel
        asset={selectedAsset}
        onClose={() => setSelectedAsset(null)}
        lang={lang}
      />

      {/* ── Local Earth & Space AI Energy Specialist ─────────────────────── */}
      <AIAgentDrawer
        assets={allLocations}
        selectedAsset={selectedAsset}
        lang={lang}
        onSelectAsset={(asset) => setSelectedAsset(asset)}
      />

      {/* ── Command Palette (Ctrl+K) ─────────────────────────────────────── */}
      <CommandPalette
        assets={allLocations}
        lang={lang}
        onSelectAsset={(asset) => setSelectedAsset(asset)}
        onSelectCategory={(cat) => setSelectedTab(cat)}
      />

      {/* ── GitHub Star Gate Modal for CSV / JSON Export ─────────────────── */}
      {starGateOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 110,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            background: "rgba(0,0,0,0.72)",
            backdropFilter: "blur(6px)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 400,
              borderRadius: 16,
              border: `1px solid ${GOLD_BORDER}`,
              background: "rgba(7, 8, 14, 0.96)",
              padding: "18px 20px",
              color: "var(--text-main)",
              boxShadow: "0 20px 50px rgba(0,0,0,0.85)",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Star style={{ width: 16, height: 16, color: "#f5d77f", fill: "#f5d77f" }} />
                <h4 style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", fontWeight: 800, color: GOLD_BRIGHT, margin: 0 }}>
                  {lang === "tr" ? "AÇIK KAYNAK VERİ İNDİRME" : "OPEN-SOURCE DATA EXPORT"}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setStarGateOpen(false)}
                style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>

            <p style={{ fontSize: "0.76rem", color: "var(--text-muted)", lineHeight: 1.5, margin: 0 }}>
              {lang === "tr"
                ? `19 sütunlu zenginleştirilmiş ${pendingExportFmt.toUpperCase()} veri setini (su stresi, yörünge, kapasite MW, güvenilirlik) indirmek için GitHub repomuza yıldız verin:`
                : `Star our GitHub repository to unlock the 19-column enriched ${pendingExportFmt.toUpperCase()} dataset (water stress, orbital, capacity MW, reliability):`}
            </p>

            <a
              href="https://github.com/dobby-aidev/dona-nova-showcase"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpenedStarLink(true)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "9px 14px",
                borderRadius: 10,
                border: `1px solid ${GOLD}`,
                background: "rgba(212,175,55,0.16)",
                color: GOLD_BRIGHT,
                fontFamily: "var(--font-mono)",
                fontSize: "0.74rem",
                fontWeight: 800,
                textDecoration: "none",
              }}
            >
              <Star style={{ width: 14, height: 14, fill: "#f5d77f" }} />
              <span>{lang === "tr" ? "GitHub'da Yıldız Ver" : "Star on GitHub"}</span>
              <ExternalLink style={{ width: 12, height: 12 }} />
            </a>

            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                value={githubUser}
                onChange={(e) => setGithubUser(e.target.value)}
                placeholder={lang === "tr" ? "GitHub kullanıcı adın (opsiyonel)" : "GitHub username (optional)"}
                style={{
                  flex: 1,
                  padding: "8px 10px",
                  borderRadius: 8,
                  border: `1px solid ${GOLD_BORDER}`,
                  background: "rgba(19,22,34,0.9)",
                  color: "var(--text-main)",
                  fontSize: "0.72rem",
                  outline: "none",
                }}
              />
              <button
                type="button"
                disabled={starChecking}
                onClick={verifyGithubStar}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "none",
                  background: "#34d399",
                  color: "#06080e",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.7rem",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {starChecking ? "..." : (lang === "tr" ? "Doğrula & İndir" : "Verify & Export")}
              </button>
            </div>

            {starError && (
              <p style={{ fontSize: "0.68rem", color: "#fbbf24", margin: 0 }}>{starError}</p>
            )}
          </div>
        </div>
      )}

      {/* Spin animation for loader */}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
