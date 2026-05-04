import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get("url");

  if (!url) {
    return new NextResponse("Missing url parameter", { status: 400 });
  }

  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error("Failed to fetch image");
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const headers = new Headers();
    headers.set("Content-Type", res.headers.get("Content-Type") || "image/jpeg");
    // Cache for 1 day (86400 seconds) in the browser, immutable prevents re-validation
    headers.set("Cache-Control", "public, max-age=86400, immutable");

    return new NextResponse(buffer, { headers });
  } catch (error) {
    console.error("Error proxying image:", error);
    // Return a 1x1 transparent pixel or empty response on error so it doesn't break UI layout as badly
    return new NextResponse(null, { status: 500 });
  }
}
