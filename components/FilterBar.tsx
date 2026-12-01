import { Suspense } from "react";
import Link from "next/link";
import {
  COUNTRIES,
  DIVISION_LABELS,
  GAME_DIVISIONS,
  GAME_LABELS,
  GAMES,
  PAGE_SIZES,
  POINT_TYPE_LABELS,
  POINT_TYPES,
  ZONES,
  type Zone,
} from "@/lib/config";
import { countryName } from "@/lib/format";
import { getDivisionAvailability } from "@/lib/leaderboard";
import { leaderboardHref, regionKind, type Filters } from "@/lib/params";
import { getSeasons } from "@/lib/seasons";
import { NavSelect, type NavGroup } from "./NavSelect";

// Nombres en español calculados en el servidor para no depender del Intl del navegador.
const ZONE_CODES = Object.keys(ZONES) as Zone[];
const COUNTRY_OPTIONS = COUNTRIES.map((c) => ({ value: c, label: countryName(c) })).sort((a, b) =>
  a.label.localeCompare(b.label, "es"),
);

export function FilterBar({ filters }: { filters: Filters }) {
  const f = filters;
  const href = (changes: Partial<Filters>) => leaderboardHref(f, { page: 1, ...changes });

  const regionGroups: NavGroup[] = [
    { options: [{ value: "global", label: "Global", href: href({ region: "global" }) }] },
    { label: "Zonas", options: ZONE_CODES.map((z) => ({ value: z, label: ZONES[z], href: href({ region: z }) })) },
    {
      label: "Países",
      options: COUNTRY_OPTIONS.map((c) => ({ value: c.value, label: c.label, href: href({ region: c.value }) })),
    },
  ];

  return (
    <div className="flex flex-wrap items-end gap-3">
      <NavSelect
        id="game"
        label="Juego"
        value={f.game}
        groups={[{ options: GAMES.map((g) => ({ value: g, label: GAME_LABELS[g], href: href({ game: g }) })) }]}
      />
      <Suspense
        fallback={
          <NavSelect
            id="season"
            label="Temporada"
            value=""
            groups={[{ options: [{ value: "", label: "Cargando…", href: "" }] }]}
            disabled
            className="w-48"
          />
        }
      >
        <SeasonSelect filters={f} />
      </Suspense>
      <Suspense fallback={<DivisionSelect filters={f} />}>
        <DivisionSelectWithAvailability filters={f} />
      </Suspense>
      <NavSelect
        id="points"
        label="Ranking por"
        value={f.points}
        groups={[
          { options: POINT_TYPES.map((p) => ({ value: p, label: POINT_TYPE_LABELS[p], href: href({ points: p }) })) },
        ]}
      />
      <NavSelect id="region" label="País o zona" value={f.region} groups={regionGroups} className="max-w-56" />
      {regionKind(f.region) === "country" && <RankScopeToggle filters={f} />}
      <NavSelect
        id="page-size"
        label="Por página"
        value={String(f.pageSize)}
        groups={[
          {
            options: PAGE_SIZES.map((s) => ({
              value: String(s),
              label: String(s),
              // Mantener a la vista el primer jugador de la página actual.
              href: leaderboardHref(f, { pageSize: s, page: Math.floor(((f.page - 1) * f.pageSize) / s) + 1 }),
            })),
          },
        ]}
      />
    </div>
  );
}

async function SeasonSelect({ filters }: { filters: Filters }) {
  const seasons = await getSeasons(filters.game);
  const options = seasons.map((s) => ({
    value: s.guid,
    label: s.label,
    href: leaderboardHref(filters, { season: s.guid, page: 1 }),
  }));
  // Temporada de la URL que no está en la lista: se muestra igualmente.
  if (!seasons.some((s) => s.guid === filters.season)) {
    options.unshift({ value: filters.season, label: "Otra temporada", href: leaderboardHref(filters) });
  }
  return <NavSelect id="season" label="Temporada" value={filters.season} groups={[{ options }]} className="max-w-60" />;
}

function DivisionSelect({
  filters,
  availability,
}: {
  filters: Filters;
  availability?: Partial<Record<string, boolean>>;
}) {
  const divisions = GAME_DIVISIONS[filters.game];
  return (
    <NavSelect
      id="division"
      label="División"
      value={filters.division}
      disabled={!availability || divisions.length === 1}
      groups={[
        {
          options: divisions.map((d) => {
            const available = availability?.[d] ?? true;
            return {
              value: d,
              label: `${DIVISION_LABELS[d]}${available ? "" : " (sin datos)"}`,
              href: leaderboardHref(filters, { division: d, page: 1 }),
              disabled: !available,
            };
          }),
        },
      ]}
    />
  );
}

async function DivisionSelectWithAvailability({ filters }: { filters: Filters }) {
  const availability = await getDivisionAvailability(filters.game, filters.season, filters.points);
  return <DivisionSelect filters={filters} availability={availability} />;
}

/** Con un país elegido: puesto nacional o mundial. */
function RankScopeToggle({ filters }: { filters: Filters }) {
  const item = (scope: Filters["rankScope"], label: string) => {
    const active = filters.rankScope === scope;
    return (
      <Link
        href={leaderboardHref(filters, { rankScope: scope, page: 1 })}
        aria-current={active ? "true" : undefined}
        className={`inline-flex h-7 items-center rounded-md px-3 text-sm font-medium ${
          active
            ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-50"
            : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        }`}
      >
        {label}
      </Link>
    );
  };
  return (
    <div>
      <span className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">Puesto</span>
      <div className="inline-flex h-9 items-center gap-0.5 rounded-lg border border-zinc-300 bg-zinc-100 p-0.5 dark:border-zinc-700 dark:bg-zinc-900">
        {item("local", "Nacional")}
        {item("world", "Mundial")}
      </div>
    </div>
  );
}
