// Basit rate limiting middleware (IP bazlı)
import { NextRequest, NextResponse } from "next/server";

const WINDOW_SIZE = 60 * 1000; // 1 dakika
const MAX_REQUESTS = 20;
const ipMap = new Map<string, { count: number; start: number }>();

export function rateLimit(req: NextRequest): NextResponse | undefined {
  const ip = req.headers.get("x-forwarded-for") || "unknown";
  const now = Date.now();
  const entry = ipMap.get(ip);

  if (!entry || now - entry.start > WINDOW_SIZE) {
    ipMap.set(ip, { count: 1, start: now });
    return;
  }

  if (entry.count >= MAX_REQUESTS) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  entry.count++;
  ipMap.set(ip, entry);
}
