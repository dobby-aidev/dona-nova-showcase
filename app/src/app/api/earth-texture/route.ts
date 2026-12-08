import { NextResponse } from "next/server";

/**
 * Server-side proxy for NASA GIBS daily VIIRS True-Color Earth texture.
 * Prevents browser CORS tainting that causes black WebGL textures.
 */
export async function GET() {
  try {
    const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10);
    const gibsUrl =
      `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi` +
      `?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0` +
      `&LAYERS=VIIRS_SNPP_CorrectedReflectance_TrueColor` +
      `&CRS=EPSG:4326&BBOX=-90,-180,90,180&WIDTH=2048&HEIGHT=1024` +
      `&FORMAT=image/jpeg&TIME=${yesterday}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(gibsUrl, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timer);

    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !contentType.startsWith("image/")) {
      return NextResponse.json({ error: "NASA GIBS image unavailable" }, { status: 502 });
    }

    const buffer = await res.arrayBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "NASA GIBS fetch failed" }, { status: 502 });
  }
}

export const dynamic = "force-dynamic";
