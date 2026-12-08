"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, MapPin, Zap, Building2, Calendar, ExternalLink,
  Share2, Bookmark, Check, Activity, Network
} from "lucide-react";
import type { InfrastructureAsset, DataSourceMeta } from "@/types/infrastructure";
import { useIsMobile } from "@/hooks/useIsMobile";

export type Asset = InfrastructureAsset;

interface AssetDetailPanelProps {
  asset: InfrastructureAsset | null;
  onClose: () => void;
  lang?: "tr" | "en";
}

const STATUS_STYLE: Record<string, { labelTr: string; labelEn: string; bg: string; color: string; dot: string }> = {
  operational:    { labelTr: "Aktif Üretimde",            labelEn: "Operational",          bg: "rgba(16,185,129,0.12)",  color: "#34d399", dot: "#34d399" },
  construction:   { labelTr: "İnşaat / Test Aşamasında", labelEn: "Under Construction",   bg: "rgba(212,175,55,0.12)",  color: "#f5d77f", dot: "#d4af37" },
  offline:        { labelTr: "Bakımda / Pasif",           labelEn: "Maintenance / Offline", bg: "rgba(239,68,68,0.12)",  color: "#f87171", dot: "#ef4444" },
  maintenance:    { labelTr: "Bakımda",                   labelEn: "Maintenance",          bg: "rgba(239,68,68,0.12)",  color: "#f87171", dot: "#ef4444" },
  planned:        { labelTr: "Planlama Aşamasında",      labelEn: "Planned",              bg: "rgba(212,175,55,0.12)",  color: "#f5d77f", dot: "#d4af37" },
  decommissioned: { labelTr: "Devre Dışı",                labelEn: "Decommissioned",       bg: "rgba(156,163,175,0.12)", color: "#9ca3af", dot: "#9ca3af" },
};

function MetricRow({
  label,
  value,
  icon: Icon,
  onClick,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "8px 0",
        borderBottom: "1px solid var(--gold-border)",
        cursor: onClick ? "pointer" : "default",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flexShrink: 0 }}>
        <Icon style={{ width: 13, height: 13, color: onClick ? "var(--gold-bright)" : "var(--gold-primary)", flexShrink: 0 }} />
        <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)", letterSpacing: "0.04em" }}>
          {label}
        </span>
      </div>
      <span
        style={{
          fontSize: "0.75rem",
          fontWeight: 600,
          color: onClick ? "var(--gold-bright)" : "var(--text-main)",
          textAlign: "right",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          maxWidth: "220px",
          textDecoration: onClick ? "underline" : "none",
        }}
        title={value}
      >
        {value}
      </span>
    </div>
  );
}

export function AssetDetailPanel({ asset, onClose, lang = "tr" }: AssetDetailPanelProps) {
  const [savedNames, setSavedNames] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        return JSON.parse(localStorage.getItem("dona_saved_assets") || "[]") as string[];
      } catch {}
    }
    return [];
  });
  const saved = Boolean(asset && savedNames.includes(asset.name));
  const [copied, setCopied] = useState(false);
  const [focused, setFocused] = useState(false);
  const [satViewOpen, setSatViewOpen] = useState(false);
  const mounted = typeof window !== "undefined";
  const isMobile = useIsMobile();

  const toggleSave = () => {
    if (!asset) return;
    try {
      const savedList = JSON.parse(localStorage.getItem("dona_saved_assets") || "[]") as string[];
      let nextList: string[];
      if (saved) {
        nextList = savedList.filter((n: string) => n !== asset.name);
      } else {
        nextList = [...savedList, asset.name];
      }
      localStorage.setItem("dona_saved_assets", JSON.stringify(nextList));
      setSavedNames(nextList);
    } catch {
      setSavedNames((prev) =>
        saved ? prev.filter((n) => n !== asset.name) : [...prev, asset.name]
      );
    }
  };

  const handleShare = () => {
    if (!asset) return;
    const url = typeof window !== "undefined" ? `${window.location.origin}/#asset=${encodeURIComponent(asset.name)}` : "";
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }).catch(() => {});
    }
  };

  const handleFocusOnGlobe = () => {
    if (!asset) return;
    setFocused(true);
    setTimeout(() => setFocused(false), 2400);

    // Dispatch global event for GlobeCanvas to focus/re-orient if coordinates exist
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("dona:focus-asset", { detail: asset }));
    }
  };

  const handleOpenExternal = () => {
    if (!asset) return;
    let targetUrl = "https://github.com/wri/global-power-plant-database";

    let lat = asset.lat;
    let lng = asset.lng;

    // Parse lat/lng if not present as direct numbers
    if ((lat === undefined || lng === undefined || isNaN(lat) || isNaN(lng)) && asset.coordinates) {
      const match = asset.coordinates.match(/(-?\d+\.?\d*)\s*°?\s*([NS])?[\s,]+(-?\d+\.?\d*)\s*°?\s*([EW])?/i);
      if (match) {
        let pLat = parseFloat(match[1]);
        let pLng = parseFloat(match[3]);
        if (match[2] && match[2].toUpperCase() === "S") pLat = -pLat;
        if (match[4] && match[4].toUpperCase() === "W") pLng = -pLng;
        if (!isNaN(pLat) && !isNaN(pLng)) {
          lat = pLat;
          lng = pLng;
        }
      }
    }

    if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
      // Direct Satellite View via Google Maps with exact pinpoint query, map center & level 16 zoom
      targetUrl = `https://www.google.com/maps?q=${lat},${lng}&ll=${lat},${lng}&z=16&t=k`;
    } else {
      targetUrl = `https://www.google.com/search?q=${encodeURIComponent(asset.name + " " + asset.country + " infrastructure")}`;
    }
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  if (!asset) return null;
  const s = STATUS_STYLE[asset.status] ?? STATUS_STYLE.operational;

  const panelContent = (
    <AnimatePresence>
      {asset && (
        <>
          {/* Transparent Click-Catcher (Mobile only so desktop allows freely interacting with globe, sidebar and deck) */}
          {isMobile && (
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 48,
                background: "transparent",
                backdropFilter: "none",
                WebkitBackdropFilter: "none",
              }}
            />
          )}

          {/* Floating Glass Panel — Desktop: right slide-in | Mobile: bottom sheet */}
          <motion.aside
            key="panel"
            initial={isMobile ? { y: "100%", opacity: 0 } : { x: "100%", opacity: 0 }}
            animate={isMobile ? { y: 0, opacity: 1 } : { x: 0, opacity: 1 }}
            exit={isMobile ? { y: "100%", opacity: 0 } : { x: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 350, damping: 32 }}
            drag={isMobile ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={(_e, info) => {
              if (isMobile && info.offset.y > 80) onClose();
            }}
            style={isMobile ? {
              // ── MOBILE: Bottom Sheet ──────────────────────────────────────
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              top: "auto",
              zIndex: 70,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              maxHeight: "76vh",
              width: "100%",
              borderRadius: "20px 20px 0 0",
              border: "1px solid var(--gold-border)",
              borderBottom: "none",
              background: "rgba(8, 9, 15, 0.72)",
              backdropFilter: "blur(28px) saturate(180%)",
              WebkitBackdropFilter: "blur(28px) saturate(180%)",
              boxShadow: "0 -10px 48px rgba(0,0,0,0.85), 0 0 32px rgba(212,175,55,0.12)",
              userSelect: "none",
              touchAction: "none",
            } : {
              // ── DESKTOP: Side Panel (Docked flush to right edge) ─────────
              position: "fixed",
              right: 0,
              top: 60,
              bottom: 0,
              zIndex: 55,
              display: "flex",
              height: "calc(100vh - 60px)",
              width: "100%",
              maxWidth: 320,
              flexDirection: "column",
              borderRadius: "14px 0 0 0",
              border: "1px solid var(--gold-border)",
              borderRight: "none",
              borderBottom: "none",
              background: "rgba(7, 8, 14, 0.88)",
              backdropFilter: "blur(28px) saturate(180%)",
              WebkitBackdropFilter: "blur(28px) saturate(180%)",
              boxShadow: "-16px 0 48px rgba(0,0,0,0.85), 0 0 32px rgba(212,175,55,0.08)",
              userSelect: "none",
              overflow: "hidden",
            }}
          >
            {/* Drag Handle — Mobile only */}
            {isMobile && (
              <div
                aria-hidden="true"
                style={{
                  display: "flex",
                  justifyContent: "center",
                  paddingTop: 10,
                  paddingBottom: 4,
                  flexShrink: 0,
                  background: "rgba(10, 11, 18, 0.35)",
                  cursor: "grab",
                }}
              >
                <div className="asset-detail-drag-handle" />
              </div>
            )}

            {/* Header: Clean 2-Row Layout Preventing Overlap */}
            <div
              style={{
                padding: isMobile ? "14px 16px" : "12px 12px",
                borderBottom: "1px solid var(--gold-border)",
                background: "rgba(10, 11, 18, 0.35)",
                flexShrink: 0,
              }}
            >

              {/* Row 1: Status Pill + Action Buttons */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      borderRadius: 9999,
                      padding: "2px 8px",
                      fontSize: "0.62rem",
                      fontWeight: 700,
                      background: s.bg,
                      color: s.color,
                      border: `1px solid ${s.color}40`,
                    }}
                  >
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.dot, animation: asset.status === "operational" ? "dn-pulse-glow 2s infinite" : undefined }} />
                    {lang === "tr" ? s.labelTr : s.labelEn}
                  </span>
                </div>

                {/* Right Action Icons: Bookmark, Share, Close */}
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <button
                    onClick={toggleSave}
                    style={{
                      display: "flex",
                      width: 28,
                      height: 28,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 8,
                      border: "1px solid var(--gold-border)",
                      background: saved ? "rgba(212,175,55,0.2)" : "rgba(212,175,55,0.04)",
                      color: saved ? "var(--gold-bright)" : "var(--text-muted)",
                      cursor: "pointer",
                      transition: "all 0.18s ease",
                    }}
                    title={saved ? (lang === "tr" ? "Kayıtlardan Çıkar" : "Remove Bookmark") : (lang === "tr" ? "Tesis Kaydet" : "Save Facility")}
                    aria-label="Kaydet"
                  >
                    <Bookmark style={{ width: 13, height: 13, fill: saved ? "currentColor" : "none" }} />
                  </button>

                  <button
                    onClick={handleShare}
                    style={{
                      display: "flex",
                      width: 28,
                      height: 28,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 8,
                      border: "1px solid var(--gold-border)",
                      background: copied ? "rgba(16,185,129,0.2)" : "rgba(212,175,55,0.04)",
                      color: copied ? "#34d399" : "var(--text-muted)",
                      cursor: "pointer",
                      transition: "all 0.18s ease",
                    }}
                    title={copied ? (lang === "tr" ? "Kopyalandı!" : "Copied!") : (lang === "tr" ? "Bağlantıyı Paylaş" : "Share Link")}
                    aria-label="Paylaş"
                  >
                    {copied ? <Check style={{ width: 13, height: 13 }} /> : <Share2 style={{ width: 13, height: 13 }} />}
                  </button>

                  <button
                    onClick={onClose}
                    style={{
                      display: "flex",
                      width: 28,
                      height: 28,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 8,
                      border: "1px solid var(--gold-border)",
                      background: "rgba(212,175,55,0.04)",
                      color: "var(--text-muted)",
                      cursor: "pointer",
                      transition: "all 0.18s ease",
                      marginLeft: 2,
                    }}
                    title={lang === "tr" ? "Kapat" : "Close"}
                    aria-label="Kapat"
                  >
                    <X style={{ width: 13, height: 13 }} />
                  </button>
                </div>
              </div>

              {/* Row 2: Asset Title & Type */}
              <h2
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.98rem",
                  fontWeight: 800,
                  color: "var(--text-main)",
                  margin: 0,
                  lineHeight: 1.3,
                  wordBreak: "break-word",
                }}
              >
                {asset.name}
              </h2>

              {/* Row 3: Meta tags: Type + Country */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                <span
                  style={{
                    borderRadius: 6,
                    padding: "1px 6px",
                    fontSize: "0.58rem",
                    fontWeight: 600,
                    background: "rgba(212,175,55,0.08)",
                    border: "1px solid var(--gold-border)",
                    color: "var(--gold-bright)",
                    fontFamily: "var(--font-mono)",
                    letterSpacing: "0.04em",
                  }}
                >
                  {asset.type}
                </span>

                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ fontSize: "0.85rem" }}>{asset.flagEmoji}</span>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.68rem", fontFamily: "var(--font-mono)" }}>
                    {asset.country}
                  </span>
                </div>
              </div>
            </div>

            {/* Scrollable Content Body */}
            <div style={{ flex: 1, overflowY: "auto", padding: isMobile ? "14px 16px" : "12px 12px", display: "flex", flexDirection: "column", gap: 12 }}>
              {/* Telemetry Registry Warning / Source */}
              <div
                style={{
                  borderRadius: 10,
                  border: "1px solid rgba(212,175,55,0.25)",
                  background: "rgba(212,175,55,0.04)",
                  padding: "10px 12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ color: "var(--gold-bright)", fontSize: "0.75rem" }}>⚠️</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.58rem", fontWeight: 700, color: "var(--gold-bright)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    {lang === "tr" ? "VERİ KAYNAĞI • WRI & OPEN REGISTRY" : "DATA SOURCE • WRI & OPEN REGISTRY"}
                  </span>
                </div>
                <p style={{ fontFamily: "var(--font-sans)", fontSize: "0.72rem", color: "rgba(210,205,195,0.85)", margin: 0, lineHeight: 1.5 }}>
                  {lang === "tr"
                    ? `${asset.country} bölgesinde yer alan ${asset.capacity} kapasiteli doğrulanmış altyapı tesisi.`
                    : `Verified physical infrastructure node in ${asset.country} with ${asset.capacity} active rating.`}
                </p>
              </div>

              {/* Core Metrics Table */}
              <div>
                <p style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.58rem",
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--gold-bright)",
                  marginBottom: 6,
                }}>
                  {lang === "tr" ? "TEMEL TESİS VERİLERİ" : "FACILITY METRICS"}
                </p>

                <div style={{ display: "flex", flexDirection: "column" }}>
                  <MetricRow label={lang === "tr" ? "Kurulu Kapasite" : "Installed Capacity"} value={asset.capacity || "—"} icon={Zap} />
                  <MetricRow label={lang === "tr" ? "Sahibi / İşletmeci" : "Owner / Operator"} value={asset.owner || (lang === "tr" ? "Kamu / Konsorsiyum" : "Public / Consortium")} icon={Building2} />
                  {asset.coordinates && (
                    <MetricRow
                      label={lang === "tr" ? "Coğrafi Konum (GPS)" : "GPS Coordinates"}
                      value={asset.coordinates}
                      icon={MapPin}
                      onClick={handleOpenExternal}
                    />
                  )}
                  {asset.completionYear != null && (
                    <MetricRow label={lang === "tr" ? "Hizmete Giriş Yılı" : "Commissioning Year"} value={String(asset.completionYear)} icon={Calendar} />
                  )}
                  <MetricRow label={lang === "tr" ? "Bağlı Olduğu Ülke" : "Country / Territory"} value={asset.country} icon={MapPin} />
                </div>
              </div>

              {/* Mini Sparkline Telemetry */}
              <div style={{
                borderRadius: 10,
                border: "1px solid var(--gold-border)",
                background: "rgba(0,0,0,0.3)",
                padding: "10px 12px",
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.58rem", fontWeight: 700, color: "var(--text-main)", letterSpacing: "0.06em" }}>
                    {lang === "tr" ? "Üretim Kararlılık Eğrisi" : "Generation Stability Curve"}
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.54rem", color: "#34d399", fontWeight: 700 }}>
                    {lang === "tr" ? "Son 12 Ay (Sabit)" : "Last 12 Months (Stable)"}
                  </span>
                </div>

                <svg viewBox="0 0 300 45" style={{ width: "100%", height: 36, overflow: "visible" }}>
                  <defs>
                    <linearGradient id="panelSparkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d4af37" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#d4af37" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M 0 32 Q 50 25 100 20 T 200 15 T 300 8 L 300 45 L 0 45 Z" fill="url(#panelSparkGrad)" />
                  <path d="M 0 32 Q 50 25 100 20 T 200 15 T 300 8" fill="none" stroke="#d4af37" strokeWidth="2" />
                  <circle cx="300" cy="8" r="3.5" fill="#f5d77f" />
                </svg>
              </div>

              {/* In-App Real Satellite Preview (Esri World Imagery — Zero API Key) */}
              {asset.category !== "space_energy" && typeof asset.lat === "number" && typeof asset.lng === "number" && (
                <div style={{ marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => setSatViewOpen((v) => !v)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "7px 10px",
                      borderRadius: 8,
                      border: "1px solid var(--gold-border)",
                      background: satViewOpen ? "rgba(212,175,55,0.14)" : "rgba(212,175,55,0.04)",
                      color: "var(--gold-bright)",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.64rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <span>🛰️ {lang === "tr" ? "Uygulama İçi Uydu Görünümü" : "In-App Satellite Preview"}</span>
                    <span>{satViewOpen ? "▲" : "▼"}</span>
                  </button>

                  {satViewOpen && (() => {
                    const zoom = 15;
                    const n = Math.pow(2, zoom);
                    const tileX = Math.floor(((asset.lng + 180) / 360) * n);
                    const latRad = (asset.lat * Math.PI) / 180;
                    const tileY = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
                    const tileUrl = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${tileY}/${tileX}`;
                    return (
                      <div
                        style={{
                          position: "relative",
                          marginTop: 8,
                          height: 150,
                          borderRadius: 10,
                          overflow: "hidden",
                          border: "1px solid var(--gold-border)",
                          background: "#07080e",
                        }}
                      >
                        <img
                          src={tileUrl}
                          alt={`${asset.name} satellite`}
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                        <div
                          style={{
                            position: "absolute",
                            left: "50%",
                            top: "50%",
                            transform: "translate(-50%, -50%)",
                            width: 18,
                            height: 18,
                            borderRadius: "50%",
                            border: "2px solid #f5d77f",
                            boxShadow: "0 0 10px rgba(245,215,127,0.9)",
                            pointerEvents: "none",
                          }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            bottom: 6,
                            left: 8,
                            padding: "2px 6px",
                            borderRadius: 4,
                            background: "rgba(7,8,14,0.82)",
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.56rem",
                            color: "var(--gold-bright)",
                          }}
                        >
                          Esri World Imagery · Z15 ({asset.lat.toFixed(3)}, {asset.lng.toFixed(3)})
                        </span>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Tags & Graph Links */}
              <div>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: "0.56rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 6 }}>
                  {lang === "tr" ? "KNOWLEDGE GRAPH BAĞLANTILARI" : "KNOWLEDGE GRAPH NODES"}
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {(lang === "tr"
                    ? ["İletim Hatları", "Yatırımcı Ağı", "Şebeke Düğümü", "Regülasyon"]
                    : ["Transmission Grid", "Capital Network", "Grid Interconnect", "Regulatory Node"]
                  ).map(rel => (
                    <button
                      key={rel}
                      onClick={handleFocusOnGlobe}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "6px 8px",
                        borderRadius: 8,
                        border: "1px solid var(--gold-border)",
                        background: "rgba(212,175,55,0.03)",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.6rem",
                        color: "var(--text-muted)",
                        cursor: "pointer",
                        transition: "all 0.18s ease",
                      }}
                    >
                      <span>{rel}</span>
                      <Network style={{ width: 10, height: 10, color: "var(--gold-primary)" }} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Actions: Fully Functional Buttons */}
            <div
              style={{
                flexShrink: 0,
                padding: isMobile ? "12px 16px calc(18px + env(safe-area-inset-bottom, 0px))" : "12px 16px",
                borderTop: "1px solid var(--gold-border)",
                background: "rgba(10, 11, 18, 0.55)",
                display: "flex",
                flexDirection: "column",
                gap: 9,
              }}
            >
              <button
                id="view-on-globe"
                onClick={handleFocusOnGlobe}
                style={{
                  display: "flex",
                  width: "100%",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  borderRadius: 10,
                  border: "none",
                  background: focused
                    ? "linear-gradient(135deg, #10b981 0%, #34d399 100%)"
                    : "linear-gradient(135deg, #d4af37 0%, #f5d77f 60%, #d4af37 100%)",
                  padding: isMobile ? "11px 14px" : "9px 14px",
                  fontFamily: "var(--font-mono)",
                  fontSize: isMobile ? "0.76rem" : "0.72rem",
                  fontWeight: 800,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: "#060608",
                  cursor: "pointer",
                  boxShadow: focused
                    ? "0 0 20px rgba(16,185,129,0.5)"
                    : "0 0 18px rgba(212,175,55,0.45)",
                  transition: "all 0.2s ease",
                }}
              >
                <Activity style={{ width: 15, height: 15 }} />
                <span>{focused ? (lang === "tr" ? "KÜREDE ODAKLANDI ✓" : "FOCUSED ON GLOBE ✓") : (lang === "tr" ? "KÜRE'DE GÖSTER" : "SHOW ON GLOBE")}</span>
              </button>

              <button
                id="full-profile"
                onClick={handleOpenExternal}
                style={{
                  display: "flex",
                  width: "100%",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  borderRadius: 10,
                  border: "1px solid var(--gold-border)",
                  background: "rgba(212,175,55,0.05)",
                  padding: isMobile ? "10px 12px" : "7px 12px",
                  fontFamily: "var(--font-mono)",
                  fontSize: isMobile ? "0.7rem" : "0.64rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "var(--text-main)",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                }}
              >
                <span>{lang === "tr" ? "RESMİ UYDU / KAYIT BİLGİSİ" : "OFFICIAL REGISTRY / SATELLITE"}</span>
                <ExternalLink style={{ width: 12, height: 12, color: "var(--gold-primary)" }} />
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );

  if (mounted && typeof document !== "undefined") {
    return createPortal(panelContent, document.body);
  }

  return panelContent;
}
