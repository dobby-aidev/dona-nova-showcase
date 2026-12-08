"use client";

import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send, X, ShieldCheck, MapPin, Orbit } from "lucide-react";
import type { InfrastructureAsset } from "@/types/infrastructure";
import { analyzeSelectedAsset } from "@/lib/energy/energy-manager";
import { synthesizeRagAnswer } from "@/lib/ai/local-rag";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Message {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
  matchedAssets?: InfrastructureAsset[];
  retrievedCount?: number;
}

interface AIAgentDrawerProps {
  assets?: InfrastructureAsset[];
  selectedAsset?: InfrastructureAsset | null;
  lang?: "tr" | "en";
  onSelectAsset?: (asset: InfrastructureAsset) => void;
}

const SAMPLE_PROMPTS_TR = [
  "Uzay AI ve yörünge enerjisi",
  "500 MW AI merkezi ne gerekir?",
  "Su stresi riski olan merkezler",
  "Küresel enerji dengesi",
];

const SAMPLE_PROMPTS_EN = [
  "Space AI & orbital energy",
  "What if 500 MW AI cluster?",
  "Water stress risk centers",
  "Global energy balance",
];

export function AIAgentDrawer({ assets = [], selectedAsset, lang = "tr", onSelectAsset }: AIAgentDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      sender: "ai",
      text:
        lang === "tr"
          ? "Merhaba, ben Nova AI. Dünya şebekeleri ve yörünge enerji sistemleri hakkında hızlı analiz alabilirsiniz."
          : "Hello, I am Nova AI. Ask for quick insights on Earth power grids and orbital energy systems.",
      timestamp: lang === "tr" ? "Hazır" : "Ready",
    },
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const msgCounterRef = useRef(2);
  const isMobile = useIsMobile();

  const samplePrompts = lang === "tr" ? SAMPLE_PROMPTS_TR : SAMPLE_PROMPTS_EN;

  const handleSend = (textToSend?: string) => {
    const promptText = textToSend || query;
    if (!promptText.trim()) return;

    const userId = `u-${msgCounterRef.current++}`;
    const aiId = `a-${msgCounterRef.current++}`;

    const userMsg: Message = {
      id: userId,
      sender: "user",
      text: promptText,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setQuery("");
    setIsThinking(true);

    setTimeout(() => {
      const { reply, matchedAssets, retrievedCount } = synthesizeRagAnswer(promptText, assets, lang);
      const aiMsg: Message = {
        id: aiId,
        sender: "ai",
        text: reply,
        matchedAssets,
        retrievedCount,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsThinking(false);
    }, 120);
  };

  return (
    <>
      {/* Floating Nova AI Pill — Compact Obsidian-Gold HUD */}
      {!isOpen && (
        <motion.button
          id="dona-nova-ai-trigger"
          onClick={() => setIsOpen(true)}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          style={{
            position: "fixed",
            bottom: isMobile ? 70 : 20,
            right: 16,
            zIndex: 35,
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            borderRadius: 9999,
            padding: "8px 16px",
            fontSize: "0.75rem",
            fontFamily: "var(--font-mono)",
            fontWeight: 700,
            letterSpacing: "0.06em",
            color: "var(--gold-bright)",
            border: "1px solid var(--gold-border)",
            background: "rgba(7, 8, 14, 0.9)",
            backdropFilter: "blur(16px)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.55), 0 0 16px rgba(212,175,55,0.2)",
            cursor: "pointer",
          }}
        >
          <Sparkles style={{ width: 14, height: 14, color: "var(--gold-primary)" }} />
          <span>Nova AI</span>
        </motion.button>
      )}

      {/* Compact Floating Side Panel (NOT Fullscreen — keeps 3D Globe visible) */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={isMobile ? { y: "100%", opacity: 0 } : { x: 40, opacity: 0 }}
            animate={isMobile ? { y: 0, opacity: 1 } : { x: 0, opacity: 1 }}
            exit={isMobile ? { y: "100%", opacity: 0 } : { x: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            style={
              isMobile
                ? {
                    position: "fixed",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    maxHeight: "74vh",
                    zIndex: 85,
                    display: "flex",
                    flexDirection: "column",
                    borderRadius: "18px 18px 0 0",
                    border: "1px solid var(--gold-border)",
                    borderBottom: "none",
                    background: "rgba(7, 8, 14, 0.94)",
                    backdropFilter: "blur(24px)",
                    color: "var(--text-main)",
                    boxShadow: "0 -12px 40px rgba(0,0,0,0.85)",
                    overflow: "hidden",
                  }
                : {
                    position: "fixed",
                    top: 68,
                    right: 16,
                    bottom: 16,
                    width: 370,
                    zIndex: 85,
                    display: "flex",
                    flexDirection: "column",
                    borderRadius: 16,
                    border: "1px solid var(--gold-border)",
                    background: "rgba(7, 8, 14, 0.92)",
                    backdropFilter: "blur(24px)",
                    color: "var(--text-main)",
                    boxShadow: "0 16px 48px rgba(0,0,0,0.8), 0 0 28px rgba(212,175,55,0.12)",
                    overflow: "hidden",
                  }
            }
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 16px",
                borderBottom: "1px solid var(--gold-border)",
                background: "rgba(19, 22, 34, 0.55)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid var(--gold-border)",
                    background: "rgba(7, 8, 14, 0.9)",
                  }}
                >
                  <Orbit style={{ width: 16, height: 16, color: "var(--gold-bright)" }} />
                </div>
                <div>
                  <h3
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      color: "var(--gold-bright)",
                      lineHeight: 1.2,
                    }}
                  >
                    Nova AI
                  </h3>
                  <p
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.66rem",
                      color: "var(--text-muted)",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                      marginTop: 2,
                    }}
                  >
                    <ShieldCheck style={{ width: 11, height: 11, color: "#34d399" }} />
                    {lang === "tr" ? "Yerel RAG · Dünya & Uzay AI" : "Local RAG · Earth & Space AI"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-muted)",
                  padding: 6,
                  borderRadius: 8,
                  cursor: "pointer",
                }}
                aria-label="Close"
              >
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>

            {/* Chat Messages */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: msg.sender === "user" ? "flex-end" : "flex-start",
                  }}
                >
                  <div
                    style={{
                      maxWidth: "90%",
                      borderRadius: 12,
                      padding: "10px 12px",
                      fontSize: "0.78rem",
                      lineHeight: 1.5,
                      whiteSpace: "pre-line",
                      fontFamily: "var(--font-sans)",
                      background:
                        msg.sender === "user"
                          ? "rgba(212, 175, 55, 0.16)"
                          : "rgba(19, 22, 34, 0.88)",
                      border:
                        msg.sender === "user"
                          ? "1px solid rgba(212, 175, 55, 0.45)"
                          : "1px solid rgba(212, 175, 55, 0.22)",
                      color: "var(--text-main)",
                    }}
                  >
                    <p>{msg.text}</p>
                    {msg.matchedAssets && msg.matchedAssets.length > 0 && onSelectAsset && (
                      <div
                        style={{
                          marginTop: 8,
                          paddingTop: 8,
                          borderTop: "1px solid rgba(212, 175, 55, 0.16)",
                          display: "flex",
                          flexWrap: "wrap",
                          gap: 6,
                        }}
                      >
                        {msg.matchedAssets.map((a) => (
                          <button
                            key={a.id}
                            onClick={() => {
                              onSelectAsset(a);
                              window.dispatchEvent(new CustomEvent("dona:focus-asset", { detail: a }));
                            }}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 5,
                              padding: "4px 8px",
                              borderRadius: 6,
                              border: "1px solid var(--gold-border)",
                              background: "rgba(7, 8, 14, 0.9)",
                              color: "var(--gold-bright)",
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.66rem",
                              cursor: "pointer",
                            }}
                          >
                            <MapPin style={{ width: 11, height: 11, flexShrink: 0 }} />
                            <span style={{ maxWidth: 165, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {a.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    <span
                      style={{
                        display: "block",
                        marginTop: 4,
                        fontSize: "0.62rem",
                        fontFamily: "var(--font-mono)",
                        color: "var(--text-muted)",
                        textAlign: "right",
                      }}
                    >
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              ))}

              {isThinking && (
                <div
                  style={{
                    alignSelf: "flex-start",
                    padding: "8px 12px",
                    borderRadius: 10,
                    background: "rgba(19, 22, 34, 0.9)",
                    border: "1px solid var(--gold-border)",
                    fontSize: "0.72rem",
                    fontFamily: "var(--font-mono)",
                    color: "var(--gold-bright)",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Sparkles style={{ width: 13, height: 13 }} />
                  {lang === "tr" ? "Analiz ediliyor..." : "Analyzing..."}
                </div>
              )}
            </div>

            {/* Selected Asset Context Banner */}
            {selectedAsset && (
              <div
                style={{
                  padding: "8px 14px",
                  borderTop: "1px solid rgba(212, 175, 55, 0.22)",
                  background: "rgba(19, 22, 34, 0.72)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.66rem",
                    color: "var(--text-muted)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {lang === "tr" ? "Seçili:" : "Selected:"} <strong style={{ color: "var(--text-main)" }}>{selectedAsset.name}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const userId = `u-${msgCounterRef.current++}`;
                    const aiId = `a-${msgCounterRef.current++}`;
                    const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                    setMessages((prev) => [
                      ...prev,
                      {
                        id: userId,
                        sender: "user",
                        text: lang === "tr" ? `${selectedAsset.name} analiz et` : `Analyze ${selectedAsset.name}`,
                        timestamp: ts,
                      },
                      {
                        id: aiId,
                        sender: "ai",
                        text: analyzeSelectedAsset(selectedAsset, lang),
                        timestamp: ts,
                      },
                    ]);
                  }}
                  style={{
                    flexShrink: 0,
                    padding: "4px 10px",
                    borderRadius: 6,
                    border: "1px solid var(--gold-border)",
                    background: "rgba(212, 175, 55, 0.16)",
                    color: "var(--gold-bright)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.64rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {lang === "tr" ? "Analiz Et" : "Analyze"}
                </button>
              </div>
            )}

            {/* Quick Prompts */}
            <div
              style={{
                padding: "10px 14px",
                borderTop: "1px solid rgba(212, 175, 55, 0.2)",
                background: "rgba(7, 8, 14, 0.9)",
              }}
            >
              <p
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.62rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "var(--text-muted)",
                  marginBottom: 6,
                }}
              >
                {lang === "tr" ? "Hızlı Sorular" : "Quick Prompts"}
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {samplePrompts.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(p)}
                    style={{
                      padding: "6px 8px",
                      borderRadius: 8,
                      border: "1px solid rgba(212, 175, 55, 0.22)",
                      background: "rgba(19, 22, 34, 0.78)",
                      color: "var(--text-main)",
                      fontSize: "0.68rem",
                      textAlign: "left",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      cursor: "pointer",
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Area */}
            <div
              style={{
                padding: "10px 14px",
                borderTop: "1px solid var(--gold-border)",
                background: "rgba(7, 8, 14, 0.98)",
              }}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                style={{ display: "flex", alignItems: "center", gap: 8 }}
              >
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={lang === "tr" ? "Nova AI'a soru sor..." : "Ask Nova AI..."}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: "9px 12px",
                    borderRadius: 10,
                    border: "1px solid var(--gold-border)",
                    background: "rgba(19, 22, 34, 0.95)",
                    color: "var(--text-main)",
                    fontSize: "0.78rem",
                    outline: "none",
                  }}
                />
                <button
                  type="submit"
                  style={{
                    width: 36,
                    height: 36,
                    flexShrink: 0,
                    borderRadius: 10,
                    border: "1px solid var(--gold-border)",
                    background: "rgba(212, 175, 55, 0.2)",
                    color: "var(--gold-bright)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                  aria-label="Send"
                >
                  <Send style={{ width: 15, height: 15 }} />
                </button>
              </form>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
