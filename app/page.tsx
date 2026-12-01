import { Suspense } from "react";
import Link from "next/link";
import {
  CP_CUTOFF,
  DIVISION_LABELS,
  GAME_DIVISIONS,
  GAME_SHORT_LABELS,
  POINT_TYPE_LABELS,
  SEASON_PERIOD,
  ZONES,
  type Region,
  type Zone,
} from "@/lib/config";
import { getLeaderboard } from "@/lib/leaderboard";
import { countryName, formatDate, formatNumber } from "@/lib/format";
import { leaderboardHref, parsePageParams, regionKind, type Filters } from "@/lib/params";
import { getSeasons } from "@/lib/seasons";
import { FilterBar } from "@/components/FilterBar";
import { Podium } from "@/components/Podium";
import { LeaderboardView } from "@/components/LeaderboardView";
import { Pagination } from "@/components/Pagination";
import { LeaderboardSkeleton } from "@/components/LeaderboardSkeleton";

function regionLabel(region: Region): string {
  if (region === "global") return "Global";
  return region in ZONES ? ZONES[region as Zone] : countryName(region);
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const filters = parsePageParams(await searchParams);

  return (
    <div className="space-y-6">
      <FilterBar filters={filters} />
      <Suspense key={JSON.stringify(filters)} fallback={<LeaderboardSkeleton podium={filters.page === 1} />}>
        <LeaderboardSection filters={filters} />
      </Suspense>
    </div>
  );
}

async function LeaderboardSection({ filters }: { filters: Filters }) {
  const { page, pageSize } = filters;
  const [data, seasons] = await Promise.all([getLeaderboard(filters, page, pageSize), getSeasons(filters.game)]);

  const totalPages = Math.ceil(data.total / pageSize);
  const updated = formatDate(data.calculatedAt);
  const from = (page - 1) * pageSize + 1;
  const to = from + data.players.length - 1;
  const season = seasons.find((s) => s.guid === filters.season)?.label ?? "Otra temporada";
  const region = regionLabel(filters.region);
  const kind = regionKind(filters.region);
  const division = GAME_DIVISIONS[filters.game].length > 1 ? ` · ${DIVISION_LABELS[filters.division]}` : "";
  const scope = `${GAME_SHORT_LABELS[filters.game]} · ${season}${division} · ${region}`;

  // La línea de corte es un valor de ejemplo para los CP del TCG en la temporada actual.
  const cutoff =
    filters.game === "tcg" && filters.points === "championship" && filters.season === SEASON_PERIOD
      ? CP_CUTOFF
      : null;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold tracking-tight">
          {POINT_TYPE_LABELS[filters.points]} <span className="font-normal text-zinc-500 dark:text-zinc-400">· {scope}</span>
        </h2>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-zinc-500 dark:text-zinc-400">
          <p>
            {data.players.length > 0 ? (
              <>
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {formatNumber(from)}–{formatNumber(to)}
                </span>{" "}
                de {formatNumber(data.total)} jugadores
              </>
            ) : (
              <>{formatNumber(data.total)} jugadores</>
            )}
          </p>
          {updated && <p>Actualizado el {updated}</p>}
        </div>
      </div>

      {kind === "zone" && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">El puesto es el de {region}, no el mundial.</p>
      )}
      {kind === "country" && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {filters.rankScope === "local"
            ? `El puesto es el de ${region}. Elige «Mundial» para ver el puesto en el ranking global.`
            : `Jugadores de ${region} con su puesto en el ranking global.`}
        </p>
      )}

      {data.players.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 px-4 py-12 text-center dark:border-zinc-700">
          <p className="font-medium">
            {data.total === 0 ? "Este ranking no tiene jugadores." : "No hay jugadores en esta página."}
          </p>
          {totalPages > 0 && page > totalPages && (
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              El ranking tiene {formatNumber(totalPages)} páginas.{" "}
              <Link
                href={leaderboardHref(filters, { page: 1 })}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Volver a la primera
              </Link>
            </p>
          )}
        </div>
      ) : (
        <>
          {page === 1 && <Podium players={data.players} points={filters.points} />}
          <LeaderboardView
            players={data.players}
            filters={filters}
            total={data.total}
            scopeLabel={region}
            cutoff={cutoff}
            limitless={filters.game === "tcg"}
          />
        </>
      )}

      <Pagination filters={filters} totalPages={totalPages} hasNext={data.hasNext} />
    </div>
  );
}
