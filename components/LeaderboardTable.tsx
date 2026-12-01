import { Fragment } from "react";
import Link from "next/link";
import { limitlessPlayerSearchUrl, POINT_TYPE_SHORT_LABELS, type PointType } from "@/lib/config";
import { countryName, formatNumber, formatPoints } from "@/lib/format";
import type { Player } from "@/lib/types";
import { Flag } from "./Flag";

type Row = Player & { otherRank?: number; position?: number };

type Props = {
  players: Row[];
  /** Puntos por los que se ordena: van primero y en negrita. */
  points: PointType;
  cutoff?: { value: number; label: string } | null;
  /** Encabezado de la columna `otherRank` (p. ej. "Mundial"). Sin él no se muestra. */
  otherRankLabel?: string;
  /** Enlace a la página del ranking donde está el jugador (resultados de búsqueda). */
  pageHref?: (position: number) => string;
  /** Enlazar el nombre a la búsqueda de Limitless TCG. */
  limitless?: boolean;
};

export function LeaderboardTable({ players, points, cutoff = null, otherRankLabel, pageHref, limitless }: Props) {
  // El ranking de Play! Points no trae puntos secundarios: esa columna solo sale en el de CP.
  const secondary: PointType | null = points === "championship" ? "play" : null;

  // La línea de corte va antes del primer jugador por debajo del umbral,
  // solo si el anterior lo alcanza (el corte cae dentro de esta lista).
  const cutoffIndex =
    cutoff === null
      ? -1
      : players.findIndex(
          (p, i) => i > 0 && (p.cp ?? 0) < cutoff.value && (players[i - 1].cp ?? 0) >= cutoff.value,
        );
  const columns = 4 + (secondary ? 1 : 0) + (otherRankLabel ? 1 : 0) + (pageHref ? 1 : 0);

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full text-sm">
        <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
          <tr>
            <th scope="col" className="w-14 px-3 py-2.5 text-right sm:w-16">
              Pos.
            </th>
            {otherRankLabel && (
              <th scope="col" className="hidden w-20 px-3 py-2.5 text-right sm:table-cell">
                {otherRankLabel}
              </th>
            )}
            <th scope="col" className="px-3 py-2.5">
              Jugador
            </th>
            <th scope="col" className="hidden px-3 py-2.5 md:table-cell">
              País
            </th>
            <th scope="col" className="px-3 py-2.5 text-right">
              {POINT_TYPE_SHORT_LABELS[points]}
            </th>
            {secondary && (
              <th scope="col" className="hidden px-3 py-2.5 text-right sm:table-cell">
                {POINT_TYPE_SHORT_LABELS[secondary]}
              </th>
            )}
            {pageHref && (
              <th scope="col" className="w-16 px-3 py-2.5">
                <span className="sr-only">Ver en el ranking</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          {players.map((p, i) => (
            <Fragment key={p.order}>
              {i === cutoffIndex && cutoff && (
                <tr aria-label={cutoff.label}>
                  <td colSpan={columns} className="p-0">
                    <div className="flex items-center gap-2 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                      <span className="h-px flex-1 border-t-2 border-dashed border-rose-400 dark:border-rose-500" />
                      {cutoff.label}: {formatNumber(cutoff.value)} CP
                      <span className="h-px flex-1 border-t-2 border-dashed border-rose-400 dark:border-rose-500" />
                    </div>
                  </td>
                </tr>
              )}
              <tr className="hover:bg-zinc-50 dark:hover:bg-zinc-900/60">
                <td className="px-3 py-2 text-right font-semibold tabular-nums text-zinc-500 dark:text-zinc-400">
                  {formatNumber(p.rank)}
                </td>
                {otherRankLabel && (
                  <td className="hidden px-3 py-2 text-right tabular-nums text-zinc-400 sm:table-cell dark:text-zinc-500">
                    {p.otherRank !== undefined ? formatNumber(p.otherRank) : "—"}
                  </td>
                )}
                <td className="max-w-0 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Flag country={p.country} className="text-base md:hidden" />
                    <PlayerName name={p.name} limitless={limitless} />
                  </div>
                </td>
                <td className="hidden whitespace-nowrap px-3 py-2 md:table-cell">
                  <span className="flex items-center gap-2">
                    <Flag country={p.country} className="text-base" />
                    <span className="text-zinc-600 dark:text-zinc-300">{countryName(p.country)}</span>
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatPoints(p, points)}</td>
                {secondary && (
                  <td className="hidden px-3 py-2 text-right tabular-nums text-zinc-500 sm:table-cell dark:text-zinc-400">
                    {formatPoints(p, secondary)}
                  </td>
                )}
                {pageHref && p.position !== undefined && (
                  <td className="px-3 py-2 text-right">
                    <Link
                      href={pageHref(p.position)}
                      className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Ver
                    </Link>
                  </td>
                )}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PlayerName({ name, limitless }: { name: string; limitless?: boolean }) {
  if (!name) return <span className="font-medium">—</span>;
  if (!limitless) {
    return (
      <span className="truncate font-medium" title={name}>
        {name}
      </span>
    );
  }
  return (
    <a
      href={limitlessPlayerSearchUrl(name)}
      target="_blank"
      rel="noopener noreferrer"
      title={`Buscar a ${name} en Limitless TCG (resultados y mazos)`}
      className="truncate font-medium decoration-zinc-400 underline-offset-2 hover:text-indigo-600 hover:underline dark:hover:text-indigo-400"
    >
      {name}
    </a>
  );
}
