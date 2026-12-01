import { NextResponse, type NextRequest } from "next/server";
import { getLeaderboard, LeaderboardError } from "@/lib/leaderboard";
import { parseProxyParams } from "@/lib/params";

/**
 * Proxy de solo lectura a la API de leaderboards.
 * GET /api/leaderboard?game=tcg&division=masters&season=<guid>&points=championship&region=global&rank=local&page=1&pageSize=50
 * Todos los parámetros son opcionales (valores por defecto: TCG Masters, temporada actual, CP, global).
 * region: "global", una zona (EU, NA…) o un país ISO-2 (ES, MX…).
 * rank: con un país, "local" (puesto nacional) o "world" (puesto mundial).
 */
export async function GET(request: NextRequest) {
  const params = parseProxyParams(request.nextUrl.searchParams);
  if (!params.ok) {
    return NextResponse.json({ error: params.error }, { status: 400 });
  }

  try {
    const data = await getLeaderboard(params.query, params.page, params.pageSize);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
    });
  } catch (err) {
    const status = err instanceof LeaderboardError ? err.status : 500;
    const message =
      err instanceof LeaderboardError ? err.message : "Error inesperado al obtener el ranking.";
    console.error("[api/leaderboard]", err);
    return NextResponse.json({ error: message }, { status });
  }
}
