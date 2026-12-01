import { cacheLife } from "next/cache";
import { CMS_LEADERBOARD_URL, REQUEST_TIMEOUT_MS, SEASON_PERIOD, USER_AGENT, type Game } from "./config";
import { normalizeSeason } from "./params";
import type { Season } from "./types";

const FALLBACK: Season[] = [{ guid: SEASON_PERIOD, label: "Mundial 2027" }];

const ZONE_NAMES: [RegExp, string][] = [
  [/\b(NAIC|North America)/i, "Norteamérica"],
  [/\b(EUIC|Europe)/i, "Europa"],
  [/\b(LAIC|Latin America)/i, "Latinoamérica"],
  [/\b(OCIC|Oceania)/i, "Oceanía"],
];

/**
 * Traduce el nombre del CMS: "2027 World Championships" → "Mundial 2027",
 * "EUIC 2026" → "Internacional de Europa 2026", "2026" → "Temporada 2026".
 * Si no encaja en ningún patrón, se deja tal cual.
 */
export function seasonLabel(name: string): string {
  const year = name.match(/\b(20\d\d)\b/)?.[1];
  const y = year ? ` ${year}` : "";
  if (/^\s*20\d\d\s*$/.test(name)) return `Temporada ${year}`;
  if (/world/i.test(name)) return `Mundial${y}`;
  for (const [re, zone] of ZONE_NAMES) if (re.test(name)) return `Internacional de ${zone}${y}`;
  return name.trim();
}

type CmsNode = Record<string, unknown>;

function isRecord(v: unknown): v is CmsNode {
  return typeof v === "object" && v !== null;
}

/** Busca en el árbol del CMS el componente de leaderboard de un pilar ("tcg", "vg", "pgo"). */
function findLeaderboard(node: unknown, pillar: string): CmsNode | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findLeaderboard(child, pillar);
      if (found) return found;
    }
    return null;
  }
  if (!isRecord(node)) return null;
  if (node["content-type"] === "/component/leaderboard" && node.pillarID_s === pillar) return node;
  for (const value of Object.values(node)) {
    const found = findLeaderboard(value, pillar);
    if (found) return found;
  }
  return null;
}

function parsePeriods(raw: unknown): Season[] {
  if (typeof raw !== "string") return [];
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!isRecord(json) || !Array.isArray(json.results)) return [];
  const seasons: Season[] = [];
  // Algunos periodos no llevan año (los Internacionales de 2024): el CMS los lista
  // justo después de su temporada, así que heredan el año del anterior.
  let lastYear: string | undefined;
  for (const r of json.results) {
    if (!isRecord(r) || typeof r.name !== "string") continue;
    const year = r.name.match(/\b(20\d\d)\b/)?.[1];
    const name = year || !lastYear ? r.name : `${r.name} ${lastYear}`;
    lastYear = year ?? lastYear;
    const guid = normalizeSeason(r.guid);
    if (guid && !seasons.some((s) => s.guid === guid)) seasons.push({ guid, label: seasonLabel(name) });
  }
  return seasons;
}

/** Lee las temporadas del CMS. Lanza si no hay ninguna, para que el fallo no se guarde en caché. */
async function loadSeasons(game: Game): Promise<Season[]> {
  "use cache";
  cacheLife("days");
  const res = await fetch(CMS_LEADERBOARD_URL, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`El CMS respondió con el estado ${res.status}`);
  const seasons = parsePeriods(findLeaderboard(await res.json(), game)?.periodsjson_t);
  if (seasons.length === 0) throw new Error(`El CMS no trae temporadas para ${game}`);
  return seasons;
}

/**
 * Temporadas del selector, en el orden de la web oficial (la más reciente primero).
 * Si el CMS falla se ofrece solo la temporada por defecto; la temporada por defecto
 * siempre está en la lista.
 */
export async function getSeasons(game: Game): Promise<Season[]> {
  let seasons: Season[];
  try {
    seasons = [...(await loadSeasons(game))];
  } catch (err) {
    console.error("[seasons] No se pudo leer el CMS:", err);
    return FALLBACK;
  }
  if (!seasons.some((s) => s.guid === SEASON_PERIOD)) seasons.unshift(FALLBACK[0]);
  return seasons;
}
