import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const aiAndSearchAgents = [
    "*",
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-Web",
    "anthropic-ai",
    "Google-Extended",
    "Gemini-Deep-Research",
    "PerplexityBot",
    "Perplexity-User",
    "CCBot",
    "Applebot-Extended",
    "Meta-ExternalAgent",
    "cohere-ai",
    "DuckAssistBot",
    "YouBot",
    "Bytespider",
  ];

  return {
    rules: aiAndSearchAgents.map((userAgent) => ({
      userAgent,
      allow: "/",
    })),
    sitemap: "https://nova.donacodex.com/sitemap.xml",
    host: "https://nova.donacodex.com",
  };
}
