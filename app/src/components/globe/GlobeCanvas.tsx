"use client";

import React, { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { Zap, Droplets, Plane, Server, Orbit } from "lucide-react";
import type { InfrastructureAsset } from "@/types/infrastructure";
import { useIsMobile } from "@/hooks/useIsMobile";

export type HotspotLocation = InfrastructureAsset;

export const REAL_LOCATIONS: HotspotLocation[] = [
  // ── ELEKTRİK (Electricity) ──
  {
    id: "akkuyu",
    name: "Akkuyu Nükleer Güç Santralı",
    category: "elektrik",
    type: "Nükleer Elektrik",
    capacity: "4,800 MW",
    country: "Türkiye (Mersin)",
    status: "construction",
    owner: "Akkuyu Nükleer A.Ş.",
    flagEmoji: "🇹🇷",
    lat: 36.1444,
    lng: 33.5411,
    coordinates: "36.1444° N, 33.5411° E",
    completionYear: "2025",
    investment: "$20 Milyar",
    description: "Türkiye'nin ilk nükleer güç santral projesi. Akdeniz kıyısında 4 reaktör ile ülkenin elektrik ihtiyacının %10'unu sağlayacak.",
    tags: ["Elektrik", "Nükleer", "Mersin", "Akdeniz"],
  },
  {
    id: "karapinar-ges",
    name: "Karapınar YEKA Güneş Santralı",
    category: "elektrik",
    type: "Güneş Elektrik (GES)",
    capacity: "1,350 MW",
    country: "Türkiye (Konya)",
    status: "operational",
    owner: "Kalyon Enerji",
    flagEmoji: "🇹🇷",
    lat: 37.7125,
    lng: 33.5500,
    coordinates: "37.7125° N, 33.5500° E",
    completionYear: "2023",
    investment: "$1 Milyar",
    description: "Avrupa'nın ve Türkiye'nin tek alandaki en büyük güneş enerjisi santrali. 3.5 milyon panelle 2 milyon haneye temiz elektrik sağlıyor.",
    tags: ["Elektrik", "Güneş GES", "Konya", "Temiz Enerji"],
  },
  {
    id: "soma-tes",
    name: "Soma Termik Santralı",
    category: "elektrik",
    type: "Linyit Termik Santral",
    capacity: "1,035 MW",
    country: "Türkiye (Manisa)",
    status: "operational",
    owner: "Anadolu Birlik",
    flagEmoji: "🇹🇷",
    lat: 39.1833,
    lng: 27.6000,
    coordinates: "39.1833° N, 27.6000° E",
    completionYear: "1981",
    investment: "$1.5 Milyar",
    description: "Ege bölgesinin önemli taban yük elektrik üretim tesislerinden biri.",
    tags: ["Elektrik", "Termik", "Manisa", "Şebeke"],
  },
  {
    id: "ataturk-baraji",
    name: "Atatürk Barajı & Su Deposu",
    category: "su",
    type: "Baraj & Tatlı Su Rezervuarı",
    capacity: "48.7 Milyar m³ Su / 2,400 MW HES",
    country: "Türkiye (Şanlıurfa)",
    status: "operational",
    owner: "DSİ / EÜAŞ",
    flagEmoji: "🇹🇷",
    lat: 37.4819,
    lng: 38.3183,
    coordinates: "37.4819° N, 38.3183° E",
    completionYear: "1992",
    investment: "$4 Milyar",
    description: "Güneydoğu Anadolu Projesi'nin (GAP) kalbi. Fırat Nehri üzerinde kurulu olup Türkiye'nin en büyük tatlı su ve hidroelektrik kaynağıdır.",
    tags: ["Su", "Baraj", "GAP", "Fırat", "Hidroelektrik"],
  },
  {
    id: "turkcell-gebze-dc",
    name: "Turkcell Gebze Veri Merkezi",
    category: "datacenter",
    type: "Tier III & Hyperscale DC",
    capacity: "33,000 m² / 10,000 Sunucu Kabini",
    country: "Türkiye (Kocaeli)",
    status: "operational",
    owner: "Turkcell",
    flagEmoji: "🇹🇷",
    lat: 40.8027,
    lng: 29.4307,
    coordinates: "40.8027° N, 29.4307° E",
    completionYear: "2016",
    investment: "$300 Milyon",
    description: "Türkiye'nin en büyük veri merkezlerinden biri. Doğu Akdeniz'in veri ve bulut omurgası.",
    tags: ["Veri Merkezi", "Cloud", "Tier III", "Gebze"],
  },
  {
    id: "equinix-frankfurt",
    name: "Equinix FR5 Frankfurt Campus",
    category: "datacenter",
    type: "DE-CIX Internet Exchange Hub",
    capacity: "14,000 m² / 50 MW Bilişim Gücü",
    country: "Almanya (Frankfurt)",
    status: "operational",
    owner: "Equinix",
    flagEmoji: "🇩🇪",
    lat: 50.1109,
    lng: 8.6821,
    coordinates: "50.1109° N, 8.6821° E",
    completionYear: "2019",
    investment: "$450 Milyon",
    description: "Avrupa kıtasının en yoğun internet trafiğini taşıyan DE-CIX omurga tesislerinden biri.",
    tags: ["Veri Merkezi", "Internet Exchange", "Avrupa", "AI Compute"],
  },
];

function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/* ── Circular Glow Sprite Texture for Crisp Round Points ────────────────── */
function createCirclePointTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.45, "rgba(255, 255, 255, 0.85)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/* ── WebGL 3D Point Cloud for 3,160+ Infrastructure Facilities ────────── */
function InfrastructurePointCloud({ locations }: { locations: HotspotLocation[] }) {
  const earthLocations = useMemo(
    () => locations.filter((l) => l.category !== "space_energy"),
    [locations]
  );

  const circleTexture = useMemo(() => createCirclePointTexture(), []);

  const [positions, colors] = useMemo(() => {
    const p = new Float32Array(earthLocations.length * 3);
    const c = new Float32Array(earthLocations.length * 3);

    earthLocations.forEach((loc, i) => {
      const v = latLngToVector3(loc.lat, loc.lng, 1.008);
      p[i * 3] = v.x;
      p[i * 3 + 1] = v.y;
      p[i * 3 + 2] = v.z;

      if (loc.category === "su") {
        c[i * 3] = 0.0; c[i * 3 + 1] = 0.88; c[i * 3 + 2] = 1.0; // Cyan
      } else if (loc.category === "datacenter") {
        c[i * 3] = 0.15; c[i * 3 + 1] = 0.9; c[i * 3 + 2] = 0.52; // Emerald
      } else if (loc.category === "ulasim") {
        c[i * 3] = 0.78; c[i * 3 + 1] = 0.45; c[i * 3 + 2] = 1.0; // Violet
      } else if (loc.type?.includes("Güneş") || loc.type?.includes("Solar")) {
        c[i * 3] = 1.0; c[i * 3 + 1] = 0.78; c[i * 3 + 2] = 0.18; // Amber Gold
      } else if (loc.type?.includes("Nükleer") || loc.type?.includes("Nuclear")) {
        c[i * 3] = 0.92; c[i * 3 + 1] = 0.35; c[i * 3 + 2] = 0.98; // Purple
      } else {
        c[i * 3] = 0.95; c[i * 3 + 1] = 0.68; c[i * 3 + 2] = 0.18; // Warm Gold
      }
    });

    return [p, c];
  }, [earthLocations]);

  if (earthLocations.length === 0) return null;

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.022}
        map={circleTexture || undefined}
        vertexColors
        transparent
        alphaTest={0.05}
        opacity={0.9}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

/* ── Orbital / Space AI Energy Layer (LEO / GEO / Lunar) ───────────────── */
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const UNIT_RING_POINTS = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0, 0.035),
];

function OrbitalSpaceEnergyLayer({
  spaceLocations,
  selectedId,
  onSelect,
}: {
  spaceLocations: HotspotLocation[];
  selectedId: string | null;
  onSelect: (loc: HotspotLocation | null) => void;
}) {
  // Memoize beam line segments geometry in 1 draw call (no per-render GPU leak)
  const beamGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (const loc of spaceLocations) {
      if (loc.owner === "SpaceX Starlink") continue;
      const orbitType = loc.spaceTelemetry?.orbitType;
      const isLiveSat = loc.id.startsWith("sat-");
      const radius =
        orbitType === "LEO"
          ? isLiveSat ? 1.16 : 1.21
          : orbitType === "MEO"
            ? 1.26
            : orbitType === "Lunar"
              ? 1.44
              : 1.35;
      pts.push(latLngToVector3(loc.lat, loc.lng, 1.005));
      pts.push(latLngToVector3(loc.lat, loc.lng, radius));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [spaceLocations]);

  // Ground-track 90-min orbital arc for selected satellite/space node
  const selectedTrackGeometry = useMemo(() => {
    if (!selectedId) return null;
    const sel = spaceLocations.find((l) => l.id === selectedId);
    if (!sel) return null;
    const orbitType = sel.spaceTelemetry?.orbitType;
    const isLiveSat = sel.id.startsWith("sat-");
    const radius =
      orbitType === "LEO"
        ? isLiveSat ? 1.165 : 1.215
        : orbitType === "MEO"
          ? 1.265
          : orbitType === "Lunar"
            ? 1.445
            : 1.355;
    const incRad = ((sel.spaceTelemetry?.inclinationDeg ?? 53) * Math.PI) / 180;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 72; i++) {
      const theta = (i / 72) * Math.PI * 2;
      const lat = (Math.asin(Math.sin(incRad) * Math.sin(theta)) * 180) / Math.PI;
      const lng = sel.lng + ((Math.atan2(Math.cos(incRad) * Math.sin(theta), Math.cos(theta)) * 180) / Math.PI);
      pts.push(latLngToVector3(lat, lng, radius));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [selectedId, spaceLocations]);

  if (spaceLocations.length === 0) return null;

  return (
    <group>
      {/* LEO, MEO & GEO Reference Orbital Rings */}
      <mesh rotation={[Math.PI / 2.2, 0.25, 0]}>
        <torusGeometry args={[1.16, 0.0016, 8, 128]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.28} />
      </mesh>
      <mesh rotation={[Math.PI / 2.05, -0.18, 0]}>
        <torusGeometry args={[1.26, 0.0014, 8, 128]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.22} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.35, 0.0018, 8, 128]} />
        <meshBasicMaterial color="#d4af37" transparent opacity={0.32} />
      </mesh>

      {/* Batched Telemetry Beams (Single Draw Call) */}
      <lineSegments geometry={beamGeometry}>
        <lineBasicMaterial color="#38bdf8" transparent opacity={0.26} />
      </lineSegments>

      {/* Selected Satellite Ground-Track Orbit Arc */}
      {selectedTrackGeometry && (
        <lineLoop geometry={selectedTrackGeometry}>
          <lineBasicMaterial color="#f5d77f" transparent opacity={0.85} />
        </lineLoop>
      )}

      {spaceLocations.map((loc) => {
        const orbitType = loc.spaceTelemetry?.orbitType;
        const isLiveSat = loc.id.startsWith("sat-");
        const radius =
          orbitType === "LEO"
            ? isLiveSat ? 1.16 : 1.21
            : orbitType === "MEO"
              ? 1.26
              : orbitType === "Lunar"
                ? 1.44
                : 1.35;
        const pos = latLngToVector3(loc.lat, loc.lng, radius);
        const isSelected = selectedId === loc.id;
        const isStarlink = loc.owner === "SpaceX Starlink";
        const shortLabel = isLiveSat
          ? loc.name.split(" ")[0].slice(0, 8)
          : loc.spaceTelemetry?.orbitType || "ORB";

        if (isStarlink) {
          return (
            <mesh
              key={loc.id}
              position={pos}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(loc);
              }}
            >
              <sphereGeometry args={[isSelected ? 0.016 : 0.011, 8, 8]} />
              <meshBasicMaterial
                color={isSelected ? "#f5d77f" : "#38bdf8"}
                transparent
                opacity={isSelected ? 1 : 0.85}
              />
            </mesh>
          );
        }

        // Only flagship stations (ISS, Hubble, Tiangong, Sentinel-2A, SBSP) get Html badges to keep 60 FPS
        const showHtmlBadge =
          isSelected ||
          loc.id === "sat-25544" ||
          loc.id === "sat-20580" ||
          loc.id === "sat-48274" ||
          loc.id === "sat-40697" ||
          !isLiveSat;

        if (!showHtmlBadge) {
          return (
            <mesh
              key={loc.id}
              position={pos}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(loc);
              }}
            >
              <sphereGeometry args={[0.014, 8, 8]} />
              <meshBasicMaterial color="#34d399" transparent opacity={0.9} />
            </mesh>
          );
        }

        return (
          <group key={loc.id} position={pos}>
            <Html center zIndexRange={[110, 0]}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(loc);
                }}
                title={`${loc.name} (${loc.capacity})`}
                className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold shadow-lg transition-transform hover:scale-110 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "border-[#f5d77f] bg-[#131622] text-[#f5d77f] scale-110"
                    : isLiveSat
                      ? "border-emerald-400/70 bg-[#07080e]/90 text-emerald-300"
                      : "border-cyan-400/70 bg-[#07080e]/90 text-cyan-300"
                }`}
              >
                {isLiveSat && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                )}
                <Orbit className="w-2.5 h-2.5 shrink-0" />
                <span>{shortLabel}</span>
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

/* ── Preload Earth Textures ───────────────────────────────────────────── */
try {
  useTexture.preload("/textures/earth-blue-marble.jpg");
  useTexture.preload("/textures/earth-night.jpg");
  useTexture.preload("/textures/earth-topology.png");
} catch {}

/* ── Fallback Globe while Texture Loads (Deep Obsidian Sapphire) ──────── */
function EarthLoadingFallback() {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
          color="#0d1b2a"
          roughness={0.65}
          metalness={0.15}
        />
      </mesh>
      {/* Subtle Atmospheric Halo Glow */}
      <mesh scale={1.022}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.12}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* ── Verified NASA Blue Marble Earth Texture Loader ───────────────────── */
function NASAEarthGlobe({
  locations,
  activeFilter,
  selectedId,
  onSelectAsset,
  settings,
  liveEarthEnabled = false,
}: {
  locations: HotspotLocation[];
  activeFilter: string;
  selectedId: string | null;
  onSelectAsset: (loc: HotspotLocation | null) => void;
  liveEarthEnabled?: boolean;
  settings?: {
    quality: "ultra" | "high" | "performance";
    autoRotate: boolean;
    showAtmosphere: boolean;
    refreshInterval: string;
  };
}) {
  const earthGroupRef = useRef<THREE.Group>(null!);
  const isMobile = useIsMobile();
  const { camera } = useThree();
  const focusTargetRef = useRef<{ localDir: THREE.Vector3; dist: number } | null>(null);
  const pauseAutoRotateUntilRef = useRef<number>(0);

  // Suspense-powered reliable texture loader
  const [earthTexture, nightTexture, topoTexture] = useTexture(
    [
      "/textures/earth-blue-marble.jpg",
      "/textures/earth-night.jpg",
      "/textures/earth-topology.png",
    ],
    (loaded) => {
      if (Array.isArray(loaded)) {
        loaded.slice(0, 2).forEach((tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
        });
      }
    }
  );

  // Real-time UTC solar longitude for Live Earth mode
  const sunPosition = useMemo<[number, number, number]>(() => {
    const now = new Date();
    const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60;
    const sunLngDeg = (12 - utcHours) * 15;
    const v = latLngToVector3(0, sunLngDeg, 6);
    return [v.x, 1.2, v.z];
  }, []);

  const autoRotateEnabled = settings ? settings.autoRotate : true;
  const showAtmosphereEnabled = settings ? settings.showAtmosphere : true;
  const quality = settings ? settings.quality : "high";

  useEffect(() => {
    const handleFocusAsset = (e: Event) => {
      const custom = e as CustomEvent<HotspotLocation>;
      const asset = custom.detail;
      if (!asset || typeof asset.lat !== "number" || typeof asset.lng !== "number") return;
      const localDir = latLngToVector3(asset.lat, asset.lng, 1).normalize();
      const dist = asset.category === "space_energy" ? 2.15 : 1.62;
      focusTargetRef.current = { localDir, dist };
      pauseAutoRotateUntilRef.current = performance.now() + 7000;
    };
    window.addEventListener("dona:focus-asset", handleFocusAsset);
    return () => window.removeEventListener("dona:focus-asset", handleFocusAsset);
  }, []);

  useFrame((_state, delta) => {
    if (earthGroupRef.current && autoRotateEnabled && performance.now() > pauseAutoRotateUntilRef.current) {
      earthGroupRef.current.rotation.y += Math.min(delta, 0.05) * 0.012;
    }

    if (focusTargetRef.current && earthGroupRef.current) {
      const worldDir = focusTargetRef.current.localDir
        .clone()
        .applyAxisAngle(Y_AXIS, earthGroupRef.current.rotation.y);
      const targetPos = worldDir.multiplyScalar(focusTargetRef.current.dist);
      camera.position.lerp(targetPos, 0.09);
      camera.lookAt(0, 0, 0);
      if (camera.position.distanceTo(targetPos) < 0.018) {
        focusTargetRef.current = null;
      }
    }
  });

  const filtered = useMemo(() => {
    if (activeFilter === "all") return locations;
    return locations.filter((l) => l.category === activeFilter);
  }, [locations, activeFilter]);

  const spaceLocations = useMemo(
    () => filtered.filter((l) => l.category === "space_energy"),
    [filtered]
  );

  // Featured pins distributed geographically so Turkey/one region never stacks 30 pins
  const featuredLocations = useMemo(() => {
    const earthOnly = filtered.filter((l) => l.category !== "space_energy");
    const selectedLoc = earthOnly.find((l) => l.id === selectedId);
    const maxPins = isMobile ? 6 : 16;
    const countryCounts = new Map<string, number>();
    const topList: HotspotLocation[] = [];

    for (const loc of earthOnly) {
      const cKey = loc.country.split("(")[0].trim();
      const count = countryCounts.get(cKey) || 0;
      if (count >= 2) continue;
      countryCounts.set(cKey, count + 1);
      topList.push(loc);
      if (topList.length >= maxPins) break;
    }

    if (selectedLoc && !topList.some((l) => l.id === selectedLoc.id)) {
      return [...topList, selectedLoc];
    }
    return topList;
  }, [filtered, selectedId, isMobile]);

  const meshSegments = useMemo(() => {
    if (quality === "ultra") return isMobile ? 64 : 128;
    if (quality === "high") return isMobile ? 48 : 96;
    return isMobile ? 32 : 64;
  }, [quality, isMobile]);

  return (
    <group ref={earthGroupRef}>
      {/* Real-Time UTC Solar Light when Live Earth is active */}
      {liveEarthEnabled && (
        <directionalLight position={sunPosition} intensity={1.8} color="#fff7ed" />
      )}

      {/* 3D Earth Mesh — Blue Marble or Live Earth (Real-Time UTC Sun + NASA Night Grid Lights + Topology) */}
      <mesh>
        <sphereGeometry args={[1, meshSegments, meshSegments]} />
        <meshStandardMaterial
          key={liveEarthEnabled ? "live-earth-mat" : "blue-marble-mat"}
          map={earthTexture}
          bumpMap={liveEarthEnabled ? topoTexture : undefined}
          bumpScale={liveEarthEnabled ? 0.018 : 0}
          emissiveMap={liveEarthEnabled ? nightTexture : undefined}
          emissive={liveEarthEnabled ? new THREE.Color("#fbbf24") : new THREE.Color("#000000")}
          emissiveIntensity={liveEarthEnabled ? 1.35 : 0}
          roughness={liveEarthEnabled ? 0.65 : 0.55}
          metalness={0.06}
        />
      </mesh>

      {/* Atmospheric Halo Glow (Real-time toggleable, depthWrite: false ensures it NEVER occludes Earth) */}
      {showAtmosphereEnabled && (
        <mesh scale={1.022}>
          <sphereGeometry args={[1, isMobile ? 32 : 64, isMobile ? 32 : 64]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.12}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* 3,160+ Points InstancedMesh */}
      <InfrastructurePointCloud locations={filtered} />

      {/* Space / Orbital AI Energy Layer */}
      <OrbitalSpaceEnergyLayer
        spaceLocations={spaceLocations}
        selectedId={selectedId}
        onSelect={onSelectAsset}
      />

      {/* Featured Interactive Pins */}
      {featuredLocations.map((loc) => (
        <HotspotMarker
          key={loc.id}
          location={loc}
          activeFilter={activeFilter}
          selectedId={selectedId}
          onSelect={onSelectAsset}
        />
      ))}

      {/* Glowing Target Reticle on Selected Asset */}
      {selectedId && (() => {
        const sel = locations.find((l) => l.id === selectedId);
        if (!sel || typeof sel.lat !== "number" || typeof sel.lng !== "number") return null;
        const r = sel.category === "space_energy"
          ? (sel.spaceTelemetry?.orbitType === "LEO" ? 1.22 : sel.spaceTelemetry?.orbitType === "Lunar" ? 1.42 : 1.34)
          : 1.016;
        const p = latLngToVector3(sel.lat, sel.lng, r);
        return (
          <mesh position={p}>
            <sphereGeometry args={[0.024, 16, 16]} />
            <meshBasicMaterial color="#f5d77f" transparent opacity={0.75} />
          </mesh>
        );
      })()}
    </group>
  );
}

/* ── Sleek Proximity-Scaled Pin ───────────────────────────────────────── */
function HotspotMarker({
  location,
  activeFilter,
  selectedId,
  onSelect,
}: {
  location: HotspotLocation;
  activeFilter: string;
  selectedId: string | null;
  onSelect: (loc: HotspotLocation | null) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null!);

  const position = useMemo(
    () => latLngToVector3(location.lat, location.lng, 1.014),
    [location.lat, location.lng]
  );

  const worldPos = useMemo(() => new THREE.Vector3(), []);
  const normalVec = useMemo(() => new THREE.Vector3(), []);
  const camDir = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    if (!groupRef.current) return;

    groupRef.current.getWorldPosition(worldPos);

    // Backface culling
    normalVec.copy(worldPos).normalize();
    camDir.copy(camera.position).sub(worldPos).normalize();
    const dot = normalVec.dot(camDir);

    if (dot < 0.12) {
      groupRef.current.visible = false;
      return;
    }
    groupRef.current.visible = true;
  });

  const stemGeo = useMemo(
    () => new THREE.BufferGeometry().setFromPoints(UNIT_RING_POINTS),
    []
  );

  if (activeFilter !== "all" && location.category !== activeFilter) {
    return null;
  }

  const isWater = location.category === "su";
  const isTransport = location.category === "ulasim";
  const isDatacenter = location.category === "datacenter";
  const isSelected = selectedId === location.id;

  let IconComponent = Zap;
  let colorTheme = "border-amber-400 bg-amber-950/95 text-amber-300";

  if (isWater) {
    IconComponent = Droplets;
    colorTheme = "border-cyan-400 bg-cyan-950/95 text-cyan-300";
  } else if (isTransport) {
    IconComponent = Plane;
    colorTheme = "border-purple-400 bg-purple-950/95 text-purple-300";
  } else if (isDatacenter) {
    IconComponent = Server;
    colorTheme = "border-emerald-400 bg-emerald-950/95 text-emerald-300";
  }

  return (
    <group ref={groupRef} position={position}>
      {/* Surface Laser Beam (Memoized Geometry) */}
      <lineSegments geometry={stemGeo}>
        <lineBasicMaterial
          color={isWater ? "#00f0ff" : "#f59e0b"}
          transparent
          opacity={0.5}
        />
      </lineSegments>

      {/* Floating Micro HTML Pin — fixed crisp 20px size */}
      <Html center zIndexRange={[100, 0]}>
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="relative pointer-events-auto flex flex-col items-center select-none"
        >
          {/* Tooltip on Hover */}
          {hovered && !isSelected && (
            <div className="absolute bottom-full mb-1.5 px-2.5 py-1 rounded-lg border border-[#d4af37]/40 bg-[#07080e]/95 backdrop-blur-md text-white shadow-xl pointer-events-none flex items-center gap-1.5 whitespace-nowrap z-50 text-[11px] font-medium">
              <span className="truncate max-w-[150px] text-[#f5f2eb]">{location.name}</span>
              <span className="text-[#f5d77f] font-mono text-[10px]">({location.capacity})</span>
            </div>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelect(isSelected ? null : location);
            }}
            className={`cursor-pointer transition-transform duration-150 flex h-5 w-5 items-center justify-center rounded-full shadow-lg border ${colorTheme} ${
              isSelected
                ? "ring-2 ring-[#f5d77f] scale-125 z-50 opacity-100"
                : hovered
                ? "scale-115 opacity-100 ring-1 ring-white/60"
                : "opacity-90 hover:opacity-100"
            }`}
          >
            <IconComponent className="h-2.5 w-2.5" />
          </button>
        </div>
      </Html>
    </group>
  );
}

function StarField() {
  const starsRef = useRef<THREE.Points>(null!);

  const [pos, cols] = useMemo(() => {
    const count = 5000;
    const p = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    // Deterministic PRNG for pure render-safe starfield
    const prng = (seed: number) => {
      const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    for (let i = 0; i < count; i++) {
      const r1 = prng(i * 4 + 1);
      const r2 = prng(i * 4 + 2);
      const r3 = prng(i * 4 + 3);
      const r4 = prng(i * 4 + 4);
      if (i < 3000) {
        p[i * 3]     = (r1 - 0.5) * 36;
        p[i * 3 + 1] = (r2 - 0.5) * 24;
        p[i * 3 + 2] = -3 - r3 * 25;
      } else {
        const r = 8 + r1 * 32;
        const theta = r2 * Math.PI * 2;
        const phi = Math.acos(r3 * 2 - 1);
        p[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
        p[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        p[i * 3 + 2] = r * Math.cos(phi);
      }

      if (r4 < 0.75) {
        c[i * 3] = 1.0; c[i * 3 + 1] = 1.0; c[i * 3 + 2] = 1.0;
      } else if (r4 < 0.93) {
        c[i * 3] = 1.0; c[i * 3 + 1] = 0.88; c[i * 3 + 2] = 0.45;
      } else {
        c[i * 3] = 0.65; c[i * 3 + 1] = 0.92; c[i * 3 + 2] = 1.0;
      }
    }
    return [p, c];
  }, []);

  useFrame((state) => {
    if (starsRef.current) {
      starsRef.current.rotation.y = state.clock.getElapsedTime() * 0.0016;
    }
  });

  return (
    <points ref={starsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[cols, 3]} />
      </bufferGeometry>
      <pointsMaterial
        vertexColors
        size={0.046}
        sizeAttenuation
        transparent
        opacity={0.96}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

export function GlobeCanvas({
  locations = REAL_LOCATIONS,
  activeFilter = "all",
  selectedAsset,
  onSelectAsset,
  liveEarthEnabled = false,
}: {
  locations?: HotspotLocation[];
  activeFilter?: string;
  selectedAsset?: HotspotLocation | null;
  onSelectAsset?: (location: HotspotLocation | null) => void;
  lang?: "tr" | "en";
  liveEarthEnabled?: boolean;
}) {
  const isMobile = useIsMobile();

  const [globeSettings, setGlobeSettings] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("dona_radar_settings");
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return {
      quality: "high" as const,
      autoRotate: true,
      showAtmosphere: true,
      refreshInterval: "10",
    };
  });

  useEffect(() => {
    const handleSettingsChange = (e: Event) => {
      const custom = e as CustomEvent;
      if (custom.detail) {
        setGlobeSettings(custom.detail);
      }
    };
    window.addEventListener("dona:settings-change", handleSettingsChange);
    return () => window.removeEventListener("dona:settings-change", handleSettingsChange);
  }, []);

  const dprRange: [number, number] = useMemo(() => {
    if (globeSettings.quality === "ultra") return isMobile ? [1, 2.0] : [1, 2.5];
    if (globeSettings.quality === "high") return isMobile ? [1, 1.5] : [1, 1.75];
    return [1, 1.0]; // eco performance
  }, [globeSettings.quality, isMobile]);

  return (
    <div className="absolute inset-0 w-full h-full z-0 overflow-hidden" style={{ background: "#07080e" }}>
      <Canvas
        camera={{ position: [0, 0, isMobile ? 3.4 : 2.9], fov: isMobile ? 50 : 45 }}
        dpr={dprRange}
        gl={{
          antialias: globeSettings.quality !== "performance" && !isMobile,
          alpha: false,
          powerPreference: "high-performance",
          preserveDrawingBuffer: false,
        }}
        onCreated={({ gl, scene }) => {
          gl.setClearColor(0x07080e, 1);
          scene.background = new THREE.Color(0x07080e);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        {/* Calibrated Studio Cinematic Lighting — rich contrast, zero white blowout */}
        <ambientLight intensity={0.75} color="#dbeafe" />
        <directionalLight position={[5, 3.5, 5]} intensity={1.45} color="#fffcf2" />
        <directionalLight position={[-5, -2, -4]} intensity={0.5} color="#38bdf8" />
        <hemisphereLight groundColor="#07080e" color="#60a5fa" intensity={0.35} />
        
        <StarField />
        <React.Suspense fallback={<EarthLoadingFallback />}>
          <NASAEarthGlobe
            locations={locations}
            activeFilter={activeFilter}
            selectedId={selectedAsset ? selectedAsset.id : null}
            onSelectAsset={onSelectAsset || (() => {})}
            settings={globeSettings}
            liveEarthEnabled={liveEarthEnabled}
          />
        </React.Suspense>
        
        <OrbitControls
          enableZoom={true}
          enablePan={false}
          zoomSpeed={isMobile ? 0.55 : 0.75}
          rotateSpeed={isMobile ? 0.45 : 0.55}
          minDistance={isMobile ? 1.6 : 1.45}
          maxDistance={isMobile ? 5.5 : 4.2}
          enableDamping={true}
          dampingFactor={0.05}
          autoRotate={false}
          touches={{
            ONE: THREE.TOUCH.ROTATE,
            TWO: THREE.TOUCH.DOLLY_ROTATE,
          }}
        />
      </Canvas>
    </div>
  );
}
