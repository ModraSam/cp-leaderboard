import type { Player } from "@/lib/types";
import { POINT_TYPE_SHORT_LABELS, type PointType } from "@/lib/config";
import { formatNumber, formatPoints } from "@/lib/format";
import { Flag } from "./Flag";

const MEDALS = [
  {
    label: "Oro",
    ring: "ring-amber-400/70",
    bg: "bg-gradient-to-b from-amber-100 to-white dark:from-amber-500/20 dark:to-zinc-900",
    badge: "bg-amber-400 text-amber-950",
    height: "sm:pt-4",
  },
  {
    label: "Plata",
    ring: "ring-zinc-300 dark:ring-zinc-500/70",
    bg: "bg-gradient-to-b from-zinc-100 to-white dark:from-zinc-400/15 dark:to-zinc-900",
    badge: "bg-zinc-300 text-zinc-900",
    height: "sm:mt-6",
  },
  {
    label: "Bronce",
    ring: "ring-orange-300/80 dark:ring-orange-700/70",
    bg: "bg-gradient-to-b from-orange-100 to-white dark:from-orange-700/20 dark:to-zinc-900",
    badge: "bg-orange-300 text-orange-950 dark:bg-orange-600 dark:text-orange-50",
    height: "sm:mt-10",
  },
] as const;

/** Top 3 de la página 1. En escritorio se ordena 2 · 1 · 3. */
export function Podium({ players, points }: { players: Player[]; points: PointType }) {
  const top = players.slice(0, 3);
  const secondary: PointType | null = points === "championship" ? "play" : null;
  if (top.length === 0) return null;

  return (
    <section aria-label="Top 3" className="grid gap-3 sm:grid-cols-3 sm:items-start">
      {top.map((p, i) => {
        const m = MEDALS[i];
        const order = i === 0 ? "sm:order-2" : i === 1 ? "sm:order-1" : "sm:order-3";
        return (
          <article
            key={p.order}
            className={`${order} ${m.height} ${m.bg} rounded-2xl p-4 ring-2 ${m.ring} shadow-sm`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex size-9 items-center justify-center rounded-full text-sm font-bold ${m.badge}`}
                title={m.label}
              >
                {formatNumber(p.rank)}
              </span>
              <Flag country={p.country} className="text-2xl" />
            </div>
            <h3 className="mt-3 truncate text-lg font-semibold" title={p.name}>
              {p.name || "—"}
            </h3>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              <span className="text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                {formatPoints(p, points)}
              </span>{" "}
              {POINT_TYPE_SHORT_LABELS[points]}
              {secondary && (
                <>
                  {" "}
                  · {formatPoints(p, secondary)} {POINT_TYPE_SHORT_LABELS[secondary]}
                </>
              )}
            </p>
          </article>
        );
      })}
    </section>
  );
}
