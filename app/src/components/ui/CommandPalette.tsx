"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, Command, Globe, Zap, Server, Droplets,
  Truck, Orbit, ArrowRight, X, MapPin
} from "lucide-react";
import type { InfrastructureAsset } from "@/types/infrastructure";
import { searchAssetsFuzzy } from "@/lib/search/fuzzy";

interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  category: "Navigation" | "Facilities";
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  shortcut?: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  assets?: InfrastructureAsset[];
  lang?: "tr" | "en";
  onSelectAsset?: (asset: InfrastructureAsset) => void;
  onSelectCategory?: (category: string) => void;
}

export function CommandPalette({
  assets = [],
  lang = "tr",
  onSelectAsset,
  onSelectCategory,
}: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const navItems: CommandItem[] = useMemo(
    () => [
      {
        id: "nav-all",
        title: lang === "tr" ? "Tüm Küresel Radar" : "All Global Radar",
        subtitle: lang === "tr" ? "Dünya + Uzay tüm katmanlar" : "All Earth + Space layers",
        category: "Navigation",
        icon: Globe,
        shortcut: "G",
        onSelect: () => onSelectCategory?.("all"),
      },
      {
        id: "nav-energy",
        title: lang === "tr" ? "Elektrik Santralleri" : "Power Plants",
        subtitle: lang === "tr" ? "Nükleer, Güneş, Rüzgar, Hidro" : "Nuclear, Solar, Wind, Hydro",
        category: "Navigation",
        icon: Zap,
        shortcut: "E",
        onSelect: () => onSelectCategory?.("elektrik"),
      },
      {
        id: "nav-dc",
        title: lang === "tr" ? "AI Veri Merkezleri" : "AI Data Centers",
        subtitle: lang === "tr" ? "Hyperscale compute & soğutma" : "Hyperscale compute & cooling",
        category: "Navigation",
        icon: Server,
        onSelect: () => onSelectCategory?.("datacenter"),
      },
      {
        id: "nav-space",
        title: lang === "tr" ? "Uzay & Yörünge AI Enerji" : "Space & Orbital AI Energy",
        subtitle: lang === "tr" ? "LEO/GEO SBSP & yörünge kümeleri" : "LEO/GEO SBSP & orbital clusters",
        category: "Navigation",
        icon: Orbit,
        onSelect: () => onSelectCategory?.("space_energy"),
      },
      {
        id: "nav-water",
        title: lang === "tr" ? "Su & Baraj Ağları" : "Water & Reservoirs",
        subtitle: lang === "tr" ? "Tatlı su & soğutma havzaları" : "Freshwater & cooling basins",
        category: "Navigation",
        icon: Droplets,
        onSelect: () => onSelectCategory?.("su"),
      },
      {
        id: "nav-transport",
        title: lang === "tr" ? "Ulaşım & Lojistik" : "Transport Hubs",
        subtitle: lang === "tr" ? "Liman & küresel transit ağları" : "Ports & global transit hubs",
        category: "Navigation",
        icon: Truck,
        onSelect: () => onSelectCategory?.("ulasim"),
      },
    ],
    [lang, onSelectCategory]
  );

  const facilityItems: CommandItem[] = useMemo(() => {
    const matched = query.trim()
      ? searchAssetsFuzzy(assets, query, 12)
      : assets.slice(0, 6);

    return matched.map((asset) => ({
      id: `fac-${asset.id}`,
      title: `${asset.flagEmoji || "📍"} ${asset.name}`,
      subtitle: `${asset.country} · ${asset.capacity || asset.type || asset.category}`,
      category: "Facilities" as const,
      icon: asset.category === "space_energy" ? Orbit : MapPin,
      onSelect: () => onSelectAsset?.(asset),
    }));
  }, [assets, query, onSelectAsset]);

  const filteredNav = useMemo(() => {
    if (!query.trim()) return navItems;
    const q = query.toLowerCase();
    return navItems.filter(
      (i) => i.title.toLowerCase().includes(q) || i.subtitle?.toLowerCase().includes(q)
    );
  }, [navItems, query]);

  const flatFiltered = useMemo(
    () => [...filteredNav, ...facilityItems],
    [filteredNav, facilityItems]
  );

  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSelectedIdx(0);
        setOpen((prev) => !prev);
      }
      if (!open) return;
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
      if (e.key === "ArrowDown" && flatFiltered.length > 0) {
        e.preventDefault();
        setSelectedIdx((i) => (i + 1) % flatFiltered.length);
      }
      if (e.key === "ArrowUp" && flatFiltered.length > 0) {
        e.preventDefault();
        setSelectedIdx((i) => (i - 1 + flatFiltered.length) % flatFiltered.length);
      }
      if (e.key === "Enter" && flatFiltered[selectedIdx]) {
        flatFiltered[selectedIdx].onSelect();
        setOpen(false);
        setQuery("");
      }
    },
    [open, flatFiltered, selectedIdx]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  useEffect(() => {
    const openSearch = () => {
      setSelectedIdx(0);
      setOpen(true);
    };
    window.addEventListener("dona:open-search", openSearch);
    return () => window.removeEventListener("dona:open-search", openSearch);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => {
              setOpen(false);
              setQuery("");
            }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -16 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="relative w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#d4af37]/35 bg-[#07080e]/95 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[#d4af37]/20 px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-[#d4af37]" />
              <input
                ref={inputRef}
                id="command-palette-input"
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIdx(0);
                }}
                placeholder={
                  lang === "tr"
                    ? "Tesis, ülke, uzay AI veya katman ara (Ctrl+K)..."
                    : "Search facility, country, space AI, or layer (Ctrl+K)..."
                }
                className="flex-1 bg-transparent text-sm text-[#f5f2eb] placeholder-[#a39b8d] focus:outline-none"
                aria-label="Search"
              />
              <button
                onClick={() => {
                  setOpen(false);
                  setQuery("");
                }}
                className="rounded-lg p-1 text-[#a39b8d] hover:bg-white/5 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
              {flatFiltered.length === 0 ? (
                <div className="py-12 text-center text-xs font-mono text-[#a39b8d]">
                  {lang === "tr" ? `"${query}" için sonuç bulunamadı.` : `No results found for "${query}".`}
                </div>
              ) : (
                flatFiltered.map((item, idx) => {
                  const isSelected = idx === selectedIdx;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        item.onSelect();
                        setOpen(false);
                        setQuery("");
                      }}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f5f2eb]"
                          : "border border-transparent text-[#a39b8d] hover:text-[#f5f2eb]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#131622] border border-[#d4af37]/20">
                          <Icon className="h-3.5 w-3.5 text-[#f5d77f]" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#f5f2eb] truncate">{item.title}</p>
                          {item.subtitle && (
                            <p className="text-[11px] text-[#a39b8d] truncate">{item.subtitle}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.shortcut && (
                          <kbd className="rounded border border-[#d4af37]/30 px-1.5 py-0.5 font-mono text-[10px] text-[#a39b8d]">
                            {item.shortcut}
                          </kbd>
                        )}
                        <ArrowRight className={`h-3.5 w-3.5 text-[#d4af37] ${isSelected ? "opacity-100" : "opacity-0"}`} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#d4af37]/20 px-4 py-2 text-[10px] font-mono text-[#a39b8d]">
              <span>↑↓ {lang === "tr" ? "Gezin" : "Navigate"} · ↵ {lang === "tr" ? "Seç" : "Open"} · Esc</span>
              <span className="flex items-center gap-1 text-[#d4af37]">
                <Command className="h-3 w-3" /> DONA NOVA
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
