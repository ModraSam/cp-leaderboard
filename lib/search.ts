import { SEARCH_MAX_RESULTS } from "./config";
import { getFullRanking, type FullRanking } from "./leaderboard";
import { regionKind, type RankingQuery } from "./params";
import { normalizeName } from "./search-text";
import type { SearchResponse, SearchResult } from "./types";

/**
 * Descargas de rankings enteros en curso. Si llegan dos búsquedas del mismo
 * ámbito mientras se descarga, comparten la descarga en vez de pedirlo todo dos veces.
 * (Fuera de `use cache`: es código sin caché.)
 */
const inFlight = new Map<string, Promise<FullRanking>>();

function fullRanking(q: RankingQuery): Promise<FullRanking> {
  const key = JSON.stringify(q);
  let p = inFlight.get(key);
  if (!p) {
    p = getFullRanking(q).finally(() => inFlight.delete(key));
    inFlight.set(key, p);
  }
  return p;
}

/**
 * Puesto dentro de la lista con los empates de la API: comparten puesto quienes
 * tienen los mismos puntos primarios y secundarios (comprobado contra
 * `region_type=country` en España: coinciden los 1.144).
 */
function ranksWithinList(players: { cp: number | null; playPoints: number | null }[]): number[] {
  const ranks: number[] = [];
  for (let i = 0; i < players.length; i++) {
    const prev = players[i - 1];
    const same = prev && prev.cp === players[i].cp && prev.playPoints === players[i].playPoints;
    ranks.push(same ? ranks[i - 1] : i + 1);
  }
  return ranks;
}

/**
 * Busca jugadores por nombre en todo el ranking de la consulta.
 * Con un país, descarga el ranking mundial filtrado por ese país (`country=`) y
 * calcula el puesto nacional, así se tienen los dos puestos con una sola descarga.
 */
export async function searchPlayers(query: RankingQuery, text: string): Promise<SearchResponse> {
  const isCountry = regionKind(query.region) === "country";
  const scope: RankingQuery = isCountry ? { ...query, rankScope: "world" } : query;
  const full = await fullRanking(scope);

  const tokens = normalizeName(text).split(" ").filter(Boolean);
  const nationalRanks = isCountry ? ranksWithinList(full.players) : null;

  const matches: SearchResult[] = [];
  full.players.forEach((p, i) => {
    const name = normalizeName(p.name);
    if (!tokens.every((t) => name.includes(t))) return;
    if (!nationalRanks) {
      matches.push({ ...p, position: i });
    } else if (query.rankScope === "local") {
      matches.push({ ...p, rank: nationalRanks[i], otherRank: p.rank, position: i });
    } else {
      matches.push({ ...p, otherRank: nationalRanks[i], position: i });
    }
  });

  return {
    query: text,
    results: matches.slice(0, SEARCH_MAX_RESULTS),
    matches: matches.length,
    scanned: full.players.length,
    calculatedAt: full.calculatedAt,
    otherRankLabel: isCountry ? (query.rankScope === "local" ? "Mundial" : "Nacional") : undefined,
  };
}
