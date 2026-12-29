import { fetchGoogleTrendsBreakouts } from "@/lib/trends";
import type { CountryCode } from "@/lib/types";
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const country = ((searchParams.get("country") || "US").toUpperCase() as CountryCode);
  const forceRefresh = searchParams.get("refresh") === "1";

  const data = await fetchGoogleTrendsBreakouts(country, forceRefresh);
  return Response.json(data);
}
