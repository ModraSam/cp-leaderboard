export type Player = {
  /** ranking_order: único (empieza en 0), se usa como key y para ordenar. */
  order: number;
  /** rank: se repite en los empates. */
  rank: number;
  /** display_name.trim() */
  name: string;
  /** player_country_code (ISO-2). Cadena vacía si la API no lo trae. */
  country: string;
  /**
   * Championship Points (primarios o secundarios según el tipo de ranking).
   * `null` si la API no los trae: el ranking de Play! Points no tiene puntos secundarios.
   */
  cp: number | null;
  /** Play! Points (primarios o secundarios según el tipo de ranking). `null` si la API no los trae. */
  playPoints: number | null;
};

export type LeaderboardPage = {
  players: Player[];
  /** count: total de jugadores en el ranking pedido */
  total: number;
  page: number;
  hasNext: boolean;
  /** calculation_date del primer resultado, o run_time */
  calculatedAt: string;
};

export type Season = {
  /** GUID de 32 hex en minúsculas. */
  guid: string;
  /** Nombre en español. */
  label: string;
};

export type SearchResult = Player & {
  /** Posición (desde 0) dentro del ranking que se está viendo; sirve para enlazar a su página. */
  position: number;
  /** Con un país elegido: el otro puesto (mundial si se ve el nacional y al revés). */
  otherRank?: number;
};

export type SearchResponse = {
  query: string;
  results: SearchResult[];
  /** Coincidencias totales (puede haber más que `results`). */
  matches: number;
  /** Jugadores en los que se ha buscado. */
  scanned: number;
  calculatedAt: string;
  /** Qué es `otherRank`, si lo hay. */
  otherRankLabel?: string;
};
