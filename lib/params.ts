import {
  COUNTRIES,
  DEFAULT_GAME,
  DEFAULT_PAGE_SIZE,
  DEFAULT_POINT_TYPE,
  DEFAULT_RANK_SCOPE,
  DEFAULT_REGION,
  DIVISIONS,
  GAME_DIVISIONS,
  GAMES,
  MAX_API_PAGE_SIZE,
  PAGE_SIZES,
  POINT_TYPES,
  RANK_SCOPES,
  SEASON_PERIOD,
  ZONES,
  type Division,
  type Game,
  type PageSize,
  type PointType,
  type RankScope,
  type Region,
} from "./config";

/** Qué ranking se pide (sin paginación). */
export type RankingQuery = {
  game: Game;
  division: Division;
  /** GUID de 32 hex en minúsculas, sin guiones. */
  season: string;
  points: PointType;
  region: Region;
  /** Solo cuenta con un país elegido; en otro caso siempre es "local". */
  rankScope: RankScope;
};

/** Estado completo de la página, tal como va en la URL. */
export type Filters = RankingQuery & { page: number; pageSize: PageSize };

export const DEFAULT_QUERY: RankingQuery = {
  game: DEFAULT_GAME,
  division: GAME_DIVISIONS[DEFAULT_GAME][0],
  season: SEASON_PERIOD,
  points: DEFAULT_POINT_TYPE,
  region: DEFAULT_REGION,
  rankScope: DEFAULT_RANK_SCOPE,
};

// ---------------------------------------------------------------------------
// Comprobaciones

function oneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

export const isGame = (v: unknown): v is Game => oneOf(GAMES, v);
export const isPointType = (v: unknown): v is PointType => oneOf(POINT_TYPES, v);
export const isRankScope = (v: unknown): v is RankScope => oneOf(RANK_SCOPES, v);

export function isDivisionFor(game: Game, v: unknown): v is Division {
  return oneOf(DIVISIONS, v) && GAME_DIVISIONS[game].includes(v);
}

export function isZone(v: unknown): v is keyof typeof ZONES {
  return typeof v === "string" && Object.hasOwn(ZONES, v);
}

export function isCountry(v: unknown): v is (typeof COUNTRIES)[number] {
  return oneOf(COUNTRIES, v);
}

export function isRegion(v: unknown): v is Region {
  return v === "global" || isZone(v) || isCountry(v);
}

/** Acepta el GUID con o sin guiones y lo devuelve normalizado (32 hex en minúsculas). */
export function normalizeSeason(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/-/g, "").toLowerCase();
  return /^[0-9a-f]{32}$/.test(s) ? s : null;
}

export function regionKind(region: Region): "global" | "zone" | "country" {
  if (region === "global") return "global";
  return isZone(region) ? "zone" : "country";
}

/** Deja la consulta coherente: división válida para el juego y rankScope solo con país. */
function coherent(q: RankingQuery): RankingQuery {
  return {
    ...q,
    division: isDivisionFor(q.game, q.division) ? q.division : GAME_DIVISIONS[q.game][0],
    rankScope: regionKind(q.region) === "country" ? q.rankScope : "local",
  };
}

function toPositiveInt(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}

function normalizeRegionInput(v: string | undefined | null): string | undefined {
  if (v == null) return undefined;
  return v.toLowerCase() === "global" ? "global" : v.toUpperCase();
}

// ---------------------------------------------------------------------------
// Página: lo inválido cae en los valores por defecto

type RawSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parsePageParams(sp: RawSearchParams): Filters {
  const game = first(sp.game);
  const region = normalizeRegionInput(first(sp.region));
  const points = first(sp.points);
  const rank = first(sp.rank);
  const size = toPositiveInt(first(sp.size));
  const g = isGame(game) ? game : DEFAULT_QUERY.game;
  const division = first(sp.division);

  return {
    ...coherent({
      game: g,
      division: isDivisionFor(g, division) ? division : GAME_DIVISIONS[g][0],
      season: normalizeSeason(first(sp.season)) ?? DEFAULT_QUERY.season,
      points: isPointType(points) ? points : DEFAULT_QUERY.points,
      region: isRegion(region) ? region : DEFAULT_QUERY.region,
      rankScope: isRankScope(rank) ? rank : DEFAULT_QUERY.rankScope,
    }),
    page: toPositiveInt(first(sp.page)) ?? 1,
    pageSize: PAGE_SIZES.find((s) => s === size) ?? DEFAULT_PAGE_SIZE,
  };
}

// ---------------------------------------------------------------------------
// API propia: lo inválido es un error 400

type ParseResult<T> = ({ ok: true } & T) | { ok: false; error: string };

/** Lee los filtros de ranking de `/api/leaderboard` y `/api/search`. */
export function parseApiQuery(sp: URLSearchParams): ParseResult<{ query: RankingQuery }> {
  const game = sp.get("game") ?? DEFAULT_QUERY.game;
  if (!isGame(game)) return { ok: false, error: `game debe ser uno de: ${GAMES.join(", ")}` };

  const division = sp.get("division") ?? GAME_DIVISIONS[game][0];
  if (!isDivisionFor(game, division)) {
    return { ok: false, error: `para ${game}, division debe ser una de: ${GAME_DIVISIONS[game].join(", ")}` };
  }

  const season = normalizeSeason(sp.get("season") ?? DEFAULT_QUERY.season);
  if (season === null) return { ok: false, error: "season debe ser un GUID (32 caracteres hexadecimales)" };

  const points = sp.get("points") ?? DEFAULT_QUERY.points;
  if (!isPointType(points)) return { ok: false, error: `points debe ser uno de: ${POINT_TYPES.join(", ")}` };

  const region = normalizeRegionInput(sp.get("region")) ?? DEFAULT_QUERY.region;
  if (!isRegion(region)) {
    return { ok: false, error: "region debe ser global, un código de zona o un código de país admitido" };
  }

  const rank = sp.get("rank") ?? DEFAULT_QUERY.rankScope;
  if (!isRankScope(rank)) return { ok: false, error: `rank debe ser uno de: ${RANK_SCOPES.join(", ")}` };

  return { ok: true, query: coherent({ game, division, season, points, region, rankScope: rank }) };
}

/** `/api/leaderboard`: filtros + paginación. */
export function parseProxyParams(
  sp: URLSearchParams,
): ParseResult<{ query: RankingQuery; page: number; pageSize: number }> {
  const parsed = parseApiQuery(sp);
  if (!parsed.ok) return parsed;
  const page = toPositiveInt(sp.get("page") ?? "1");
  if (page === null) return { ok: false, error: "page debe ser un entero ≥ 1" };
  const pageSize = toPositiveInt(sp.get("pageSize") ?? String(DEFAULT_PAGE_SIZE));
  if (pageSize === null || pageSize > MAX_API_PAGE_SIZE) {
    return { ok: false, error: `pageSize debe ser un entero entre 1 y ${MAX_API_PAGE_SIZE}` };
  }
  return { ok: true, query: parsed.query, page, pageSize };
}

// ---------------------------------------------------------------------------
// URLs

/** Parámetros de la página para unos filtros, omitiendo los valores por defecto. */
export function filtersToSearchParams(f: Partial<Filters> & RankingQuery): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.game !== DEFAULT_QUERY.game) sp.set("game", f.game);
  if (f.division !== GAME_DIVISIONS[f.game][0]) sp.set("division", f.division);
  if (f.season !== DEFAULT_QUERY.season) sp.set("season", f.season);
  if (f.points !== DEFAULT_QUERY.points) sp.set("points", f.points);
  if (f.region !== DEFAULT_QUERY.region) sp.set("region", f.region);
  if (f.rankScope !== DEFAULT_QUERY.rankScope && regionKind(f.region) === "country") sp.set("rank", f.rankScope);
  if (f.page !== undefined && f.page > 1) sp.set("page", String(f.page));
  if (f.pageSize !== undefined && f.pageSize !== DEFAULT_PAGE_SIZE) sp.set("size", String(f.pageSize));
  return sp;
}

/** URL de la página. Los cambios se aplican sobre `base`; la división y el ámbito se corrigen si dejan de valer. */
export function leaderboardHref(base: Filters, changes: Partial<Filters> = {}): string {
  const merged = { ...base, ...changes };
  const f: Filters = { ...merged, ...coherent(merged) };
  const qs = filtersToSearchParams(f).toString();
  return qs ? `/?${qs}` : "/";
}

/** Parámetros de `/api/search` y `/api/leaderboard` (nombres de la API propia). */
export function queryToApiParams(q: RankingQuery): URLSearchParams {
  return new URLSearchParams({
    game: q.game,
    division: q.division,
    season: q.season,
    points: q.points,
    region: q.region,
    rank: q.rankScope,
  });
}
