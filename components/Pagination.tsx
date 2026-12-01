import Link from "next/link";
import Form from "next/form";
import { formatNumber } from "@/lib/format";
import { filtersToSearchParams, leaderboardHref, type Filters } from "@/lib/params";

type Props = {
  filters: Filters;
  totalPages: number;
  hasNext: boolean;
};

const btn =
  "inline-flex h-9 items-center rounded-lg border border-zinc-300 px-3 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800";
const btnDisabled =
  "inline-flex h-9 items-center rounded-lg border border-zinc-200 px-3 text-sm font-medium text-zinc-400 dark:border-zinc-800 dark:text-zinc-600";

export function Pagination({ filters, totalPages, hasNext }: Props) {
  const { page } = filters;
  const prev = page > 1 ? leaderboardHref(filters, { page: Math.max(1, Math.min(page - 1, totalPages)) }) : null;
  const next = hasNext ? leaderboardHref(filters, { page: page + 1 }) : null;
  // El formulario «Ir a página» conserva el resto de filtros como campos ocultos.
  const hidden = [...filtersToSearchParams({ ...filters, page: 1 }).entries()];

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        {prev ? (
          <Link href={prev} className={btn} rel="prev">
            ← Anterior
          </Link>
        ) : (
          <span className={btnDisabled} aria-disabled="true">
            ← Anterior
          </span>
        )}
        {next ? (
          <Link href={next} className={btn} rel="next">
            Siguiente →
          </Link>
        ) : (
          <span className={btnDisabled} aria-disabled="true">
            Siguiente →
          </span>
        )}
      </div>

      <Form action="/" className="flex items-center gap-2 text-sm">
        {hidden.map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <label htmlFor="page-input" className="text-zinc-500 dark:text-zinc-400">
          Página
        </label>
        <input
          key={page}
          id="page-input"
          name="page"
          type="number"
          min={1}
          max={Math.max(totalPages, 1)}
          defaultValue={page}
          className="h-9 w-20 rounded-lg border border-zinc-300 bg-white px-2 text-center tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
        />
        <span className="text-zinc-500 dark:text-zinc-400">de {formatNumber(Math.max(totalPages, 1))}</span>
        <button type="submit" className={btn}>
          Ir
        </button>
      </Form>
    </nav>
  );
}
