import { NextResponse } from "next/server";
import { REAL_LOCATIONS } from "@/components/globe/GlobeCanvas";
import {
  computeGlobalEnergyBalance,
  detectGridAnomalies,
  evaluateOrbitalVsTerrestrial,
  getSpaceEnergyNodes,
} from "@/lib/energy/energy-manager";
import { fetchLiveSatellites } from "@/lib/data-sources/satellites";
import { searchAssetsFuzzy } from "@/lib/search/fuzzy";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const MCP_TOOLS = [
  {
    name: "get_telemetry",
    description: "Get live Earth & Space infrastructure summary and satellite counts.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "search_infrastructure",
    description: "Fuzzy search 3,219+ power plants, AI data centers, water dams, transport hubs, and space nodes.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search term (facility, country, or type)" },
        category: { type: "string", description: "Optional: all, elektrik, datacenter, space_energy, su, ulasim" },
        limit: { type: "number", description: "Max results (default 15)" },
      },
      required: ["query"],
    },
  },
  {
    name: "list_infrastructure_categories",
    description: "List infrastructure categories with facility counts.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_water_reservoirs",
    description: "List tracked dams, hydroelectric stations, and water reservoirs.",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "number" } },
    },
  },
  {
    name: "get_grid_stats",
    description: "Get live ISS + SpaceX Starlink orbital telemetry snapshot and global capacity stats.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "analyze_ai_energy_balance",
    description: "Compute Earth vs Space AI energy balance, water-stress grid anomalies, and orbital solar comparison.",
    inputSchema: { type: "object", properties: {} },
  },
];

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      name: "dona-nova-infrastructure",
      version: "1.1.0",
      protocol: "mcp-http-jsonrpc-2.0",
      auth: "none (unlimited open access)",
      tools: MCP_TOOLS,
      endpoints: {
        llms: "/llms.txt",
        llmsFull: "/llms-full.txt",
        manifest: "/.well-known/mcp.json",
        restData: "/api/data?type=energy-balance",
      },
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = body?.id ?? null;
    const method = body?.method;

    if (method === "initialize") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2024-11-05",
            serverInfo: { name: "dona-nova-infrastructure", version: "1.1.0" },
            capabilities: { tools: {} },
          },
        },
        { headers: CORS_HEADERS }
      );
    }

    if (method === "tools/list") {
      return NextResponse.json(
        { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } },
        { headers: CORS_HEADERS }
      );
    }

    if (method === "tools/call") {
      const name = body?.params?.name as string;
      const args = (body?.params?.arguments || {}) as Record<string, unknown>;
      const allAssets = [...REAL_LOCATIONS, ...getSpaceEnergyNodes()];
      let payload: unknown;

      if (name === "search_infrastructure") {
        const q = String(args.query || "");
        const cat = String(args.category || "all");
        const limit = Number(args.limit || 15);
        const filtered = cat === "all" ? allAssets : allAssets.filter((a) => a.category === cat);
        payload = searchAssetsFuzzy(filtered, q, limit);
      } else if (name === "list_infrastructure_categories") {
        const counts = allAssets.reduce<Record<string, number>>((acc, a) => {
          acc[a.category] = (acc[a.category] || 0) + 1;
          return acc;
        }, {});
        payload = { total: allAssets.length, counts };
      } else if (name === "get_water_reservoirs") {
        const limit = Number(args.limit || 20);
        payload = allAssets.filter((a) => a.category === "su").slice(0, limit);
      } else if (name === "get_grid_stats" || name === "get_telemetry") {
        const sats = await fetchLiveSatellites().catch(() => []);
        payload = {
          terrestrialAndSpaceNodes: allAssets.length,
          liveSatellites: sats.length,
          balance: computeGlobalEnergyBalance(allAssets),
        };
      } else if (name === "analyze_ai_energy_balance") {
        payload = {
          balance: computeGlobalEnergyBalance(allAssets),
          anomalies: detectGridAnomalies(allAssets).slice(0, 12),
          orbitalVsTerrestrial: evaluateOrbitalVsTerrestrial(100),
        };
      } else {
        return NextResponse.json(
          { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } },
          { status: 400, headers: CORS_HEADERS }
        );
      }

      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] },
        },
        { headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      { jsonrpc: "2.0", id, error: { code: -32601, message: "Unsupported method" } },
      { status: 400, headers: CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: String(err) } },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}
