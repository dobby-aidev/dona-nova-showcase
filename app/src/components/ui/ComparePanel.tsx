"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { X, Scale, Droplets, Zap, Orbit, ShieldCheck, Trash2, Plus, ChevronDown, Search } from "lucide-react";
import type { InfrastructureAsset } from "@/types/infrastructure";
import { parseCapacityMW } from "@/lib/energy/energy-manager";
import { estimateWaterStress } from "@/lib/data-sources/water-stress";
import { searchAssetsFuzzy } from "@/lib/search/fuzzy";

interface ComparePanelProps {
  assets: InfrastructureAsset[];
  allAssets?: InfrastructureAsset[];
  isOpen: boolean;
  onClose: () => void;
  onAdd?: (id: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  lang?: "tr" | "en";
  embedded?: boolean;
}

export function ComparePanel({
  assets,
  allAssets = [],
  isOpen,
  onClose,
  onAdd,
  onRemove,
  onClear,
  lang = "tr",
  embedded = false,
}: ComparePanelProps) {
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [selectedCountry, setSelectedCountry] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [showPicker, setShowPicker] = useState<boolean>(false);
  const [displayLimit, setDisplayLimit] = useState<number>(24);

  const CATEGORIES = [
    { id: "all", tr: "Tümü", en: "All" },
    { id: "elektrik", tr: "Santraller", en: "Power Plants" },
    { id: "datacenter", tr: "AI DC", en: "AI DC" },
    { id: "space_energy", tr: "Uzay AI", en: "Space AI" },
    { id: "su", tr: "Su & Baraj", en: "Water & Dams" },
    { id: "ulasim", tr: "Ulaşım Hub", en: "Transport Hubs" },
  ] as const;

  const countries = useMemo(() => {
    const set = new Set<string>();
    for (const a of allAssets) {
      if (a.country?.trim()) set.add(a.country.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allAssets]);

  const pickerCandidates = useMemo(() => {
    let list = allAssets;
    if (selectedCat !== "all") {
      list = list.filter((a) => a.category === selectedCat);
    }
    if (selectedCountry !== "all") {
      list = list.filter((a) => (a.country || "").trim() === selectedCountry);
    }
    if (query.trim()) {
      return searchAssetsFuzzy(list, query.trim(), 60);
    }
    return list;
  }, [allAssets, selectedCat, selectedCountry, query]);

  const effectiveShowPicker = assets.length < 2 || showPicker;

  const deckBox = (
    <div
      style={{
        pointerEvents: "auto",
        width: "100%",
        borderRadius: 14,
        border: "1px solid var(--gold-border)",
        background: "rgba(7, 8, 14, 0.75)",
        color: "var(--text-main)",
        padding: "14px 18px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        height: 340,
        maxHeight: 340,
        overflowY: "auto",
      }}
    >
            {/* Controls Bar — matches Global Telemetry Deck 2-row layout */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
                gap: 8,
                paddingBottom: 10,
                borderBottom: "1px solid var(--gold-border)",
              }}
            >
              {/* Row 1: Category Tabs */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                  {CATEGORIES.map((tab) => {
                    const isSel = selectedCat === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSelectedCat(tab.id)}
                        style={{
                          height: 28,
                          padding: "0 11px",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 5,
                          borderRadius: 9999,
                          border: `1px solid ${isSel ? "var(--gold-primary)" : "rgba(212,175,55,0.22)"}`,
                          background: isSel ? "rgba(212,175,55,0.16)" : "rgba(7,8,14,0.6)",
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.58rem",
                          fontWeight: 700,
                          letterSpacing: "0.04em",
                          textTransform: "uppercase",
                          color: isSel ? "var(--gold-bright)" : "var(--text-muted)",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <span
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: "50%",
                            background: isSel ? "#34d399" : "rgba(212,175,55,0.4)",
                            boxShadow: isSel ? "0 0 6px #34d399" : "none",
                          }}
                        />
                        <span>{lang === "tr" ? tab.tr : tab.en}</span>
                      </button>
                    );
                  })}
                </div>
                {assets.length > 0 && (
                  <button
                    type="button"
                    onClick={onClear}
                    style={{
                      height: 28,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: "0 10px",
                      borderRadius: 8,
                      border: "1px solid rgba(212,175,55,0.28)",
                      background: "rgba(19,22,34,0.8)",
                      color: "var(--gold-bright)",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.6rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <Trash2 style={{ width: 11, height: 11 }} />
                    {lang === "tr" ? "Temizle" : "Clear"}
                  </button>
                )}
              </div>

              {/* Row 2: Global Search + Country Filter + Picker/Matrix Toggle */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "1 1 260px", flexWrap: "wrap" }}>
                  <div style={{ position: "relative", flex: "1 1 180px", maxWidth: 230 }}>
                    <Search
                      style={{
                        position: "absolute",
                        left: 10,
                        top: "50%",
                        transform: "translateY(-50%)",
                        width: 13,
                        height: 13,
                        color: "var(--text-muted)",
                        pointerEvents: "none",
                      }}
                    />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setDisplayLimit(24);
                      }}
                      placeholder={
                        lang === "tr"
                          ? "Tesis, ülke veya uydu ara..."
                          : "Search facility, country or satellite..."
                      }
                      style={{
                        width: "100%",
                        height: 28,
                        paddingLeft: 30,
                        paddingRight: 10,
                        borderRadius: 9999,
                        border: "1px solid var(--gold-border)",
                        background: "rgba(7,8,14,0.7)",
                        color: "var(--text-main)",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.62rem",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                  <select
                    value={selectedCountry}
                    onChange={(e) => {
                      setSelectedCountry(e.target.value);
                      setDisplayLimit(24);
                    }}
                    style={{
                      height: 28,
                      maxWidth: 165,
                      padding: "0 8px",
                      borderRadius: 9999,
                      border: "1px solid var(--gold-border)",
                      background: "rgba(7,8,14,0.85)",
                      color: "var(--gold-bright)",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.6rem",
                      outline: "none",
                      cursor: "pointer",
                    }}
                    aria-label={lang === "tr" ? "Ülke Filtresi" : "Country Filter"}
                  >
                    <option value="all">
                      {lang === "tr" ? `Tüm Ülkeler (${countries.length})` : `All Countries (${countries.length})`}
                    </option>
                    {countries.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                  {assets.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => setShowPicker((p) => !p)}
                      style={{
                        height: 28,
                        padding: "0 10px",
                        borderRadius: 8,
                        border: "1px solid rgba(52,211,153,0.45)",
                        background: effectiveShowPicker ? "rgba(52,211,153,0.16)" : "rgba(19,22,34,0.8)",
                        color: "#34d399",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.58rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {effectiveShowPicker
                        ? (lang === "tr" ? "Kıyaslamayı Gör" : "View Matrix")
                        : (lang === "tr" ? "+ Tesis Seç" : "+ Pick More")}
                    </button>
                  )}
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.58rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                    {assets.length}/4
                  </span>
                </div>
              </div>
            </div>

            {/* Body */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {/* Selected Summary Pills */}
              {assets.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                  {assets.map((sel) => (
                    <span
                      key={sel.id}
                      style={{
                        height: 24,
                        maxWidth: 210,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "0 8px",
                        borderRadius: 9999,
                        border: "1px solid rgba(52,211,153,0.45)",
                        background: "rgba(52,211,153,0.12)",
                        color: "#34d399",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.58rem",
                        overflow: "hidden",
                      }}
                    >
                      <span style={{ flexShrink: 0 }}>{sel.flagEmoji || "📍"}</span>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {sel.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemove(sel.id)}
                        style={{ background: "transparent", border: "none", color: "#34d399", cursor: "pointer", padding: 0, display: "inline-flex", flexShrink: 0 }}
                        title={lang === "tr" ? "Çıkar" : "Remove"}
                      >
                        <X style={{ width: 11, height: 11 }} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Global Facility Picker Grid — identical card style to Global Telemetry Deck */}
              {effectiveShowPicker && onAdd && (
                <>
                  <div
                    style={{
                      display: "grid",
                      gap: 10,
                      gridTemplateColumns: "repeat(auto-fill, minmax(195px, 1fr))",
                    }}
                  >
                    {pickerCandidates.slice(0, displayLimit).map((s) => {
                      const isSel = assets.some((a) => a.id === s.id);
                      const disabled = !isSel && assets.length >= 4;
                      return (
                        <div
                          key={s.id}
                          style={{
                            borderRadius: 10,
                            border: `1px solid ${isSel ? "rgba(52,211,153,0.55)" : "var(--gold-border)"}`,
                            background: isSel ? "rgba(52,211,153,0.08)" : "rgba(6, 7, 12, 0.28)",
                            padding: "10px 12px",
                            display: "flex",
                            flexDirection: "column",
                            gap: 6,
                            overflow: "hidden",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                            <span style={{ fontSize: "0.95rem", flexShrink: 0 }}>{s.flagEmoji || "📍"}</span>
                            <h4
                              style={{
                                fontSize: "0.74rem",
                                fontWeight: 700,
                                color: "var(--text-main)",
                                margin: 0,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                              title={s.name}
                            >
                              {s.name}
                            </h4>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, fontFamily: "var(--font-mono)", fontSize: "0.6rem" }}>
                            <span style={{ color: "var(--text-muted)", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                              {s.country} · {s.type}
                            </span>
                            <span style={{ color: "var(--gold-bright)", fontWeight: 700, flexShrink: 0 }}>
                              {s.capacity}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => (isSel ? onRemove(s.id) : onAdd(s.id))}
                            style={{
                              height: 24,
                              borderRadius: 6,
                              border: `1px solid ${isSel ? "#34d399" : "var(--gold-border)"}`,
                              background: isSel ? "rgba(52,211,153,0.16)" : "rgba(212,175,55,0.1)",
                              color: isSel ? "#34d399" : "var(--gold-bright)",
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.58rem",
                              fontWeight: 700,
                              cursor: disabled ? "not-allowed" : "pointer",
                              opacity: disabled ? 0.45 : 1,
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 4,
                            }}
                          >
                            {isSel ? (
                              <>✓ {lang === "tr" ? "Seçili" : "Selected"}</>
                            ) : (
                              <>
                                <Plus style={{ width: 10, height: 10 }} />
                                {lang === "tr" ? "Karşılaştır" : "Compare"}
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {pickerCandidates.length > displayLimit && (
                    <button
                      type="button"
                      onClick={() => setDisplayLimit((d) => d + 24)}
                      style={{
                        alignSelf: "center",
                        height: 28,
                        padding: "0 14px",
                        borderRadius: 9999,
                        border: "1px solid var(--gold-border)",
                        background: "rgba(19,22,34,0.8)",
                        color: "var(--gold-bright)",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.6rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {lang === "tr"
                        ? `Daha Fazla Göster (${pickerCandidates.length - displayLimit} kalan)`
                        : `Show More (${pickerCandidates.length - displayLimit} left)`}
                    </button>
                  )}
                </>
              )}

              {!effectiveShowPicker && assets.length > 0 && (
                <div
                  style={{
                    display: "grid",
                    gap: 10,
                    gridTemplateColumns: "repeat(auto-fill, minmax(195px, 1fr))",
                  }}
                >
                  {assets.map((asset) => {
                    const mw = parseCapacityMW(asset);
                    const isSpace = asset.category === "space_energy";
                    const waterStress = isSpace ? null : estimateWaterStress(asset.lat, asset.lng);
                    const reliability = asset.dataMeta?.reliabilityScore ?? 92;

                    return (
                      <div
                        key={asset.id}
                        style={{
                          borderRadius: 10,
                          border: "1px solid var(--gold-border)",
                          background: "rgba(6, 7, 12, 0.28)",
                          padding: "10px 12px",
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                          overflow: "hidden",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 6 }}>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                              <span style={{ fontSize: "0.9rem", flexShrink: 0 }}>{asset.flagEmoji || "📍"}</span>
                              <h4
                                style={{
                                  fontSize: "0.75rem",
                                  fontWeight: 700,
                                  color: "var(--text-main)",
                                  margin: 0,
                                  lineHeight: 1.3,
                                  overflow: "hidden",
                                  whiteSpace: "nowrap",
                                  textOverflow: "ellipsis",
                                }}
                                title={asset.name}
                              >
                                {asset.name}
                              </h4>
                            </div>
                            <p
                              style={{
                                fontSize: "0.62rem",
                                fontFamily: "var(--font-mono)",
                                color: "var(--text-muted)",
                                margin: "2px 0 0",
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {asset.country}
                            </p>
                          </div>
                          <button
                            onClick={() => onRemove(asset.id)}
                            style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: 2, flexShrink: 0 }}
                            title={lang === "tr" ? "Listeden çıkar" : "Remove"}
                          >
                            <X style={{ width: 13, height: 13 }} />
                          </button>
                        </div>

                        <div style={{ borderTop: "1px solid rgba(212,175,55,0.16)", paddingTop: 6, display: "flex", flexDirection: "column", gap: 4, fontFamily: "var(--font-mono)", fontSize: "0.68rem" }}>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <Zap style={{ width: 11, height: 11, color: "var(--gold-primary)" }} />
                              {lang === "tr" ? "Kapasite" : "Capacity"}
                            </span>
                            <span style={{ fontWeight: 700, color: "var(--gold-bright)" }}>
                              {mw > 0 ? `${mw.toLocaleString()} MW` : asset.capacity || "N/A"}
                            </span>
                          </div>

                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "var(--text-muted)" }}>{lang === "tr" ? "Durum" : "Status"}</span>
                            <span style={{ textTransform: "uppercase", color: "#34d399" }}>{asset.status}</span>
                          </div>

                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                              {isSpace ? <Orbit style={{ width: 11, height: 11, color: "#38bdf8" }} /> : <Droplets style={{ width: 11, height: 11, color: "#38bdf8" }} />}
                              {isSpace ? (lang === "tr" ? "Yörünge" : "Orbit") : (lang === "tr" ? "Su Stresi" : "Water")}
                            </span>
                            <span style={{ color: "#7dd3fc" }}>
                              {isSpace
                                ? `${asset.spaceTelemetry?.orbitType || "ORB"} (${asset.spaceTelemetry?.solarIrradianceWm2 || 1361} W/m²)`
                                : `${waterStress?.stressLevel}/5 (${waterStress?.stressLabel})`}
                            </span>
                          </div>

                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span style={{ color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                              <ShieldCheck style={{ width: 11, height: 11, color: "#34d399" }} />
                              {lang === "tr" ? "Güvenilirlik" : "Reliability"}
                            </span>
                            <span style={{ color: "var(--text-main)" }}>{reliability}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
      </div>
    </div>
  );

  if (embedded) {
    return isOpen ? deckBox : null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          style={{
            position: "fixed",
            left: "50%",
            bottom: 16,
            transform: "translateX(-50%)",
            width: "min(760px, calc(100vw - 40px))",
            maxWidth: 760,
            zIndex: 75,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            pointerEvents: "none",
          }}
          role="region"
          aria-label={lang === "tr" ? "Karşılaştırma Güvertesi" : "Compare Deck"}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              pointerEvents: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 18px",
              minHeight: 38,
              borderRadius: "10px 10px 0 0",
              border: "1px solid var(--gold-border)",
              borderBottom: "none",
              background: "rgba(7, 8, 14, 0.78)",
              color: "var(--gold-bright)",
              cursor: "pointer",
            }}
          >
            <ChevronDown style={{ width: 14, height: 14, color: "var(--gold-primary)", strokeWidth: 2.5 }} />
            <Scale style={{ width: 13, height: 13, color: "#34d399" }} />
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.64rem", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase" }}>
              {lang === "tr" ? "KARŞILAŞTIRMA GÜVERTESİ" : "COMPARE DECK"}
            </span>
          </button>
          {deckBox}
        </div>
      )}
    </AnimatePresence>
  );
}
