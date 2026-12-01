import { NextResponse, type NextRequest } from "next/server";
import { SEARCH_MIN_LENGTH } from "@/lib/config";
import { LeaderboardError } from "@/lib/leaderboard";
import { parseApiQuery } from "@/lib/params";
import { searchPlayers } from "@/lib/search";
import { normalizeName } from "@/lib/search-text";

/**
 * Búsqueda por nombre en todo el ranking de un ámbito.
 * GET /api/search?q=nombre&game=tcg&division=masters&season=<guid>&points=championship&region=ES&rank=local
 * Mismos filtros que /api/leaderboard. La primera búsqueda de un ámbito descarga
 * el ranking entero (Global Masters del TCG: ~1 min); después se sirve de memoria durante una hora.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  if (normalizeName(q).length < SEARCH_MIN_LENGTH) {
    return NextResponse.json({ error: `q debe tener al menos ${SEARCH_MIN_LENGTH} caracteres` }, { status: 400 });
  }
  if (q.length > 100) {
    return NextResponse.json({ error: "q es demasiado largo" }, { status: 400 });
  }

  const params = parseApiQuery(sp);
  if (!params.ok) {
    return NextResponse.json({ error: params.error }, { status: 400 });
  }

  try {
    const data = await searchPlayers(params.query, q);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
    });
  } catch (err) {
    const status = err instanceof LeaderboardError ? err.status : 500;
    const message =
      err instanceof LeaderboardError ? err.message : "Error inesperado al buscar en el ranking.";
    console.error("[api/search]", err);
    return NextResponse.json({ error: message }, { status });
  }
}
