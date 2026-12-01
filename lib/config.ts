/** Configuración del prototipo. Todo lo que hoy es fijo vive aquí. */

export const API_BASE_URL =
  "https://api.play.pokemon.com/services/spar/leaderboards/";

/**
 * JSON público del CMS de la web oficial con las temporadas, regiones y divisiones
 * de cada juego. De aquí sale la lista del selector de temporada.
 */
export const CMS_LEADERBOARD_URL =
  "https://championships.pokemon.com/api/1/site/content_store/item.json?url=/site/website/en-us/competitors/leaderboards/index.xml&flatten=true";

/**
 * Temporada por defecto (2026-27, «2027 World Championships»).
 * Cambiarla al empezar una temporada nueva. También se usa si el CMS no responde.
 */
export const SEASON_PERIOD = "1c13d02f09f3f0713f7e41986bef2f36";

/** User-Agent normal de navegador para las peticiones del servidor. */
export const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

/** Segundos que se reutiliza una respuesta de la API antes de volver a pedirla. */
export const REVALIDATE_SECONDS = 3600;

export const REQUEST_TIMEOUT_MS = 10_000;

// ---------------------------------------------------------------------------
// Juegos, divisiones y tipos de puntos

/** Valores de `product` en la API. */
export const GAMES = ["tcg", "vg", "pgo"] as const;
export type Game = (typeof GAMES)[number];
export const DEFAULT_GAME: Game = "tcg";

export const GAME_LABELS: Record<Game, string> = {
  tcg: "JCC (TCG)",
  vg: "Videojuego (VGC)",
  pgo: "Pokémon GO",
};

export const GAME_SHORT_LABELS: Record<Game, string> = {
  tcg: "TCG",
  vg: "VGC",
  pgo: "GO",
};

export const DIVISIONS = ["masters", "seniors", "juniors", "all"] as const;
export type Division = (typeof DIVISIONS)[number];

/** Divisiones que acepta la API en cada juego. La primera es la de por defecto. */
export const GAME_DIVISIONS: Record<Game, readonly Division[]> = {
  tcg: ["masters", "seniors", "juniors"],
  vg: ["masters", "seniors", "juniors"],
  pgo: ["all"],
};

export const DIVISION_LABELS: Record<Division, string> = {
  masters: "Masters",
  seniors: "Seniors",
  juniors: "Juniors",
  all: "Todas",
};

/** Valores de `point_type` en la API. */
export const POINT_TYPES = ["championship", "play"] as const;
export type PointType = (typeof POINT_TYPES)[number];
export const DEFAULT_POINT_TYPE: PointType = "championship";

export const POINT_TYPE_LABELS: Record<PointType, string> = {
  championship: "Championship Points",
  play: "Play! Points",
};

export const POINT_TYPE_SHORT_LABELS: Record<PointType, string> = {
  championship: "CP",
  play: "Play! Points",
};

// ---------------------------------------------------------------------------
// Regiones

/** Zonas que acepta la API (`region_type=zone`). Mismos valores que la web oficial. */
export const ZONES = {
  AP: "Oceanía",
  EU: "Europa",
  LA: "Latinoamérica",
  NA: "EE. UU. y Canadá",
  RU: "Rusia",
  SO: "Oriente Medio y Sudáfrica",
} as const;
export type Zone = keyof typeof ZONES;

/**
 * Países con jugadores en la API (`region_type=country` o `country=`, ISO-2).
 * Sacados el 22-11-2026 probando todos los códigos ISO-2 en TCG Masters y Juniors, VGC y GO
 * (temporadas 2026 y 2027). La web oficial solo ofrece una parte y llama "ROU" a Rumanía;
 * la API solo responde con "RO". Incluye códigos antiguos que aún usa la API ("AN", "CS").
 * Falta "SO" (Somalia) porque choca con la zona "SO" en el parámetro `region`.
 */
export const COUNTRIES = [
  "AD", "AE", "AF", "AL", "AM", "AN", "AO", "AR", "AT", "AU", "AW", "AZ", "BA", "BE", "BG",
  "BN", "BO", "BR", "BW", "BY", "BZ", "CA", "CH", "CL", "CO", "CR", "CS", "CW", "CY", "CZ",
  "DE", "DK", "DM", "DO", "DZ", "EC", "EE", "ES", "FI", "FR", "GA", "GB", "GE", "GG", "GH",
  "GI", "GP", "GR", "GT", "HN", "HR", "HU", "IE", "IL", "IM", "IS", "IT", "JE", "JM", "JO",
  "KM", "KW", "KZ", "LB", "LT", "LU", "LV", "MA", "MC", "MD", "MG", "MT", "MX", "NG", "NI",
  "NL", "NO", "NZ", "PA", "PE", "PL", "PT", "PY", "QA", "RO", "RS", "RW", "SA", "SE", "SI",
  "SK", "SN", "SV", "TN", "TR", "TT", "TZ", "UA", "US", "UY", "VE", "VG", "VI", "ZA",
] as const;
export type Country = (typeof COUNTRIES)[number];

/** "global", una zona o un país. */
export type Region = "global" | Zone | Country;
export const DEFAULT_REGION: Region = "global";

/**
 * Con un país elegido: puesto dentro del país (`local`, `region_type=country`)
 * o puesto mundial filtrado por país (`world`, `country=`).
 */
export const RANK_SCOPES = ["local", "world"] as const;
export type RankScope = (typeof RANK_SCOPES)[number];
export const DEFAULT_RANK_SCOPE: RankScope = "local";

// ---------------------------------------------------------------------------
// Paginación y búsqueda

/** Tamaños de página que ofrece la interfaz. */
export const PAGE_SIZES = [50, 100, 300] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 50;

/** Máximo que acepta el proxy (límite de la API). */
export const MAX_API_PAGE_SIZE = 300;

/** Búsqueda por nombre: descarga el ranking entero del ámbito elegido en páginas de 300. */
export const SEARCH_PAGE_SIZE = 300;
/** Peticiones simultáneas a la API al descargar un ranking entero. */
export const SEARCH_CONCURRENCY = 6;
/** Máximo de coincidencias que devuelve una búsqueda. */
export const SEARCH_MAX_RESULTS = 50;
/** Longitud mínima del texto a buscar. */
export const SEARCH_MIN_LENGTH = 2;
/** A partir de cuántos jugadores se avisa de que la primera búsqueda tardará. */
export const SEARCH_SLOW_THRESHOLD = 6000;

/**
 * Indicador de corte opcional: una línea en la tabla en este umbral de CP.
 * Valor fijo, no calculado, y solo para el TCG en la temporada por defecto.
 * Poner `null` para ocultarlo.
 */
export const CP_CUTOFF: { value: number; label: string } | null = {
  value: 500,
  label: "Corte de invitación al Mundial (orientativo)",
};

/** Búsqueda de jugadores en Limitless TCG (resultados oficiales y mazos). */
export function limitlessPlayerSearchUrl(name: string): string {
  return `https://limitlesstcg.com/players?q=${encodeURIComponent(name)}`;
}
