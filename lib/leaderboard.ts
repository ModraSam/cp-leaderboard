import { cacheLife } from "next/cache";
import {
  API_BASE_URL,
  GAME_DIVISIONS,
  REQUEST_TIMEOUT_MS,
  REVALIDATE_SECONDS,
  SEARCH_CONCURRENCY,
  SEARCH_PAGE_SIZE,
  USER_AGENT,
  type Division,
  type Game,
  type PointType,
} from "./config";
import { regionKind, type RankingQuery } from "./params";
import type { LeaderboardPage, Player } from "./types";

export class LeaderboardError extends Error {
  constructor(
    message: string,
    /** Código HTTP que debería devolver la API propia. */
    readonly status: number,
  ) {
    super(message);
    this.name = "LeaderboardError";
  }
}

// ---------------------------------------------------------------------------
// Validación y normalización de la respuesta

type RawResult = {
  rank: number;
  ranking_order: number;
  primary_point_type?: string;
  primary_point_total: number;
  secondary_point_type?: string | null;
  secondary_point_total: number;
  calculation_date?: string;
  player_country_code?: string | null;
  display_name?: string | null;
};

type RawResponse = {
  results: RawResult[];
  count: number;
  next: string | null;
  run_time?: string;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function isRawResult(v: unknown): v is RawResult {
  return (
    isRecord(v) &&
    typeof v.rank === "number" &&
    typeof v.ranking_order === "number" &&
    typeof v.primary_point_total === "number" &&
    typeof v.secondary_point_total === "number"
  );
}

function isRawResponse(v: unknown): v is RawResponse {
  return (
    isRecord(v) &&
    Array.isArray(v.results) &&
    v.results.every(isRawResult) &&
    typeof v.count === "number" &&
    (v.next === null || typeof v.next === "string")
  );
}

function normalizePlayer(r: RawResult, points: PointType): Player {
  const country = (r.player_country_code ?? "").trim().toUpperCase();
  // Con point_type=play, los primarios son los Play! Points y no hay secundarios
  // (secondary_point_type es null y el total viene a 0).
  const primaryIsPlay = (r.primary_point_type ?? points) === "play";
  const secondary = r.secondary_point_type === null ? null : r.secondary_point_total;
  return {
    order: r.ranking_order,
    rank: r.rank,
    name: (r.display_name ?? "").trim(),
    country: /^[A-Z]{2}$/.test(country) ? country : "",
    cp: primaryIsPlay ? secondary : r.primary_point_total,
    playPoints: primaryIsPlay ? r.primary_point_total : secondary,
  };
}

// ---------------------------------------------------------------------------
// Cliente de la API

/** Parámetros de la API de Play! Pokémon para una consulta. */
function apiSearchParams(q: RankingQuery, page: number, pageSize: number): URLSearchParams {
  const kind = regionKind(q.region);
  const sp = new URLSearchParams({
    product: q.game,
    division: q.division,
    period: q.season,
    point_type: q.points,
    page_size: String(pageSize),
    page: String(page),
    // Sin sort_by la API devuelve un orden arbitrario.
    sort_by: "ranking_order:asc",
  });
  if (kind === "country" && q.rankScope === "world") {
    // Ranking mundial filtrado por país: conserva el puesto mundial.
    sp.set("region_type", "global");
    sp.set("region", "global");
    sp.set("country", q.region);
  } else {
    sp.set("region_type", kind);
    sp.set("region", q.region);
  }
  return sp;
}

type RawPage = { players: Player[]; total: number; hasNext: boolean; calculatedAt: string };

async function fetchPage(
  q: RankingQuery,
  page: number,
  pageSize: number,
  init: RequestInit & { next?: { revalidate?: number } } = {},
): Promise<RawPage> {
  const url = `${API_BASE_URL}?${apiSearchParams(q, page, pageSize)}`;

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new LeaderboardError("No se pudo contactar con la API de Play! Pokémon.", 504);
  }

  if (!res.ok) {
    throw new LeaderboardError(`La API de Play! Pokémon respondió con el estado ${res.status}.`, 502);
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw new LeaderboardError("La API devolvió una respuesta que no es JSON.", 502);
  }
  if (!isRawResponse(json)) {
    throw new LeaderboardError("La API devolvió datos con un formato inesperado.", 502);
  }

  return {
    players: json.results.map((r) => normalizePlayer(r, q.points)).sort((a, b) => a.order - b.order),
    total: json.count,
    hasNext: json.next !== null,
    calculatedAt: json.results[0]?.calculation_date ?? json.run_time ?? "",
  };
}

/**
 * Pide una página del ranking. El resultado se guarda en memoria una hora
 * (`use cache` + revalidate del fetch); los errores no se guardan.
 */
export async function getLeaderboard(q: RankingQuery, page: number, pageSize: number): Promise<LeaderboardPage> {
  "use cache";
  cacheLife({ stale: 300, revalidate: REVALIDATE_SECONDS, expire: REVALIDATE_SECONDS * 2 });

  const data = await fetchPage(q, page, pageSize, { next: { revalidate: REVALIDATE_SECONDS } });
  return { players: data.players, total: data.total, page, hasNext: data.hasNext, calculatedAt: data.calculatedAt };
}

export type FullRanking = { players: Player[]; total: number; calculatedAt: string };

/** Ejecuta `fn` sobre `items` con como mucho `limit` llamadas a la vez. */
async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/**
 * Una página de 300 para la búsqueda, guardada en memoria una hora. Va aparte de
 * `getLeaderboard` para no guardar además la respuesta cruda en la caché de `fetch`.
 * Se cachea página a página (~3 s cada una) porque Next corta las funciones
 * `use cache` que tardan más de `useCacheTimeout` (54 s por defecto), y el
 * ranking global entero tarda ~1 min.
 */
async function getSearchPage(q: RankingQuery, page: number): Promise<RawPage> {
  "use cache";
  cacheLife({ stale: 300, revalidate: REVALIDATE_SECONDS, expire: REVALIDATE_SECONDS * 2 });
  try {
    return await fetchPage(q, page, SEARCH_PAGE_SIZE, { cache: "no-store" });
  } catch {
    await new Promise((r) => setTimeout(r, 1000));
    return fetchPage(q, page, SEARCH_PAGE_SIZE, { cache: "no-store" });
  }
}

/**
 * Ranking entero de una consulta: páginas de 300 con `SEARCH_CONCURRENCY`
 * peticiones a la vez. Cada página se cachea una hora (ver `getSearchPage`);
 * esta función no se cachea y solo junta las páginas.
 * Lo usa la búsqueda por nombre: Global Masters del TCG son ~131 páginas.
 */
export async function getFullRanking(q: RankingQuery): Promise<FullRanking> {
  const first = await getSearchPage(q, 1);
  const pages = Math.ceil(first.total / SEARCH_PAGE_SIZE);
  const rest = await mapPool(
    Array.from({ length: Math.max(pages - 1, 0) }, (_, i) => i + 2),
    SEARCH_CONCURRENCY,
    (page) => getSearchPage(q, page),
  );

  // Si el ranking se recalcula a mitad de la descarga puede haber repetidos: se quitan por ranking_order.
  const byOrder = new Map<number, Player>();
  for (const p of [first, ...rest].flatMap((r) => r.players)) byOrder.set(p.order, p);
  const players = [...byOrder.values()].sort((a, b) => a.order - b.order);

  return { players, total: first.total, calculatedAt: first.calculatedAt };
}

/** Qué divisiones del juego responden con jugadores en esa temporada. La primera siempre se ofrece. */
export async function getDivisionAvailability(
  game: Game,
  season: string,
  points: PointType,
): Promise<Partial<Record<Division, boolean>>> {
  const divisions = GAME_DIVISIONS[game];
  const entries = await Promise.all(
    divisions.map(async (division, i): Promise<[Division, boolean]> => {
      if (i === 0) return [division, true];
      try {
        const data = await getLeaderboard(
          { game, division, season, points, region: "global", rankScope: "local" },
          1,
          1,
        );
        return [division, data.total > 0];
      } catch {
        return [division, false];
      }
    }),
  );
  return Object.fromEntries(entries);
}
