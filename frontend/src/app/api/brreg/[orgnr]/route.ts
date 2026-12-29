import { NextResponse } from "next/server";
import { fetchBrregCompany, isValidOrgnr } from "@/lib/brreg";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ orgnr: string }> }) {
  const { orgnr } = await params;
  if (!isValidOrgnr(orgnr)) return NextResponse.json({ error: "Invalid orgnr" }, { status: 400 });
  try {
    const company = await fetchBrregCompany(orgnr);
    if (!company) return NextResponse.json({ error: "Not found" }, { status: 404 });
    // Company registry data changes rarely: cache a day at the CDN.
    return NextResponse.json(company, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" } });
  } catch (error) {
    console.error("brreg:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
