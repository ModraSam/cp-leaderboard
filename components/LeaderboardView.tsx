"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  SEARCH_CONCURRENCY,
  SEARCH_MAX_RESULTS,
  SEARCH_MIN_LENGTH,
  SEARCH_PAGE_SIZE,
  SEARCH_SLOW_THRESHOLD,
} from "@/lib/config";
import { formatNumber } from "@/lib/format";
import { leaderboardHref, queryToApiParams, type Filters } from "@/lib/params";
import { normalizeName } from "@/lib/search-text";
import type { Player, SearchResponse } from "@/lib/types";
import { LeaderboardTable } from "./LeaderboardTable";
import { SearchBar } from "./SearchBar";

type Props = {
  players: Player[];
  filters: Filters;
  /** Jugadores del ranking que se está viendo (donde buscará la búsqueda completa). */
  total: number;
  /** "Global", "Europa", "España"… */
  scopeLabel: string;
  cutoff: { value: number; label: string } | null;
  limitless: boolean;
};

type SearchState =
  | { status: "idle" }
  | { status: "loading"; query: string; startedAt: number }
  | { status: "done"; data: SearchResponse }
  | { status: "error"; query: string; message: string };

/** Segundos aproximados de la primera búsqueda: páginas de 300, 6 a la vez, ~3,5 s cada tanda. */
function estimateSeconds(total: number): number {
  const rounds = Math.ceil(Math.ceil(total / SEARCH_PAGE_SIZE) / SEARCH_CONCURRENCY);
  return Math.max(5, Math.round((rounds * 3.5) / 5) * 5);
}

/**
 * Tabla de la página cargada con búsqueda por nombre:
 * - mientras se escribe, filtra la página cargada;
 * - con Intro o el botón, busca en todo el ranking del ámbito (`/api/search`).
 */
export function LeaderboardView({ players, filters, total, scopeLabel, cutoff, limitless }: Props) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const q = normalizeName(query);
  const filtered = useMemo(
    () => (q === "" ? players : players.filter((p) => normalizeName(p.name).includes(q))),
    [players, q],
  );
  const canSearchAll = q.length >= SEARCH_MIN_LENGTH;

  function changeQuery(value: string) {
    setQuery(value);
    // Al editar se vuelve al filtro de la página; la búsqueda en curso se cancela.
    if (search.status !== "idle") {
      abortRef.current?.abort();
      setSearch({ status: "idle" });
    }
  }

  async function searchAll() {
    const text = query.trim();
    if (!canSearchAll) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setSearch({ status: "loading", query: text, startedAt: Date.now() });

    const params = queryToApiParams(filters);
    params.set("q", text);
    try {
      const res = await fetch(`/api/search?${params}`, { signal: controller.signal });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
            ? body.error
            : `el servidor respondió con el estado ${res.status}.`;
        setSearch({ status: "error", query: text, message });
        return;
      }
      setSearch({ status: "done", data: body as SearchResponse });
    } catch (err) {
      if (controller.signal.aborted) return;
      setSearch({ status: "error", query: text, message: err instanceof Error ? err.message : String(err) });
    }
  }

  function clear() {
    abortRef.current?.abort();
    setQuery("");
    setSearch({ status: "idle" });
  }

  const pageHref = (position: number) =>
    leaderboardHref(filters, { page: Math.floor(position / filters.pageSize) + 1 });

  return (
    <div className="space-y-3">
      <SearchBar
        value={query}
        onChange={changeQuery}
        onSubmit={searchAll}
        canSubmit={canSearchAll && search.status !== "loading"}
        submitLabel={`Buscar en ${scopeLabel}`}
      />

      {search.status === "idle" && q !== "" && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400" aria-live="polite">
          {filtered.length} de {players.length} jugadores de esta página.{" "}
          {canSearchAll ? (
            <>
              Pulsa Intro para buscar en los {formatNumber(total)} jugadores del ranking.{" "}
            </>
          ) : (
            <>Escribe al menos {SEARCH_MIN_LENGTH} letras para buscar en todo el ranking. </>
          )}
          <ClearButton onClick={clear} />
        </p>
      )}

      {search.status === "loading" && <SearchProgress total={total} startedAt={search.startedAt} query={search.query} />}

      {search.status === "error" && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
        >
          No se pudo buscar «{search.query}»: {search.message}{" "}
          <button type="button" onClick={searchAll} className="font-medium underline">
            Reintentar
          </button>
        </div>
      )}

      {search.status === "done" ? (
        <SearchResults
          data={search.data}
          filters={filters}
          scopeLabel={scopeLabel}
          pageHref={pageHref}
          limitless={limitless}
          onClear={clear}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 px-4 py-10 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          Ningún jugador de esta página coincide.
          {canSearchAll && search.status === "idle" && (
            <>
              <br />
              <button
                type="button"
                onClick={searchAll}
                className="mt-2 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Buscar «{query.trim()}» en todo el ranking ({scopeLabel})
              </button>
            </>
          )}
        </div>
      ) : (
        <LeaderboardTable players={filtered} points={filters.points} cutoff={cutoff} limitless={limitless} />
      )}
    </div>
  );
}

function ClearButton({ onClick, label = "Borrar búsqueda" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
    >
      {label}
    </button>
  );
}

function SearchProgress({ total, startedAt, query }: { total: number; startedAt: number; query: string }) {
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const elapsed = Math.floor((now - startedAt) / 1000);
  const slow = total > SEARCH_SLOW_THRESHOLD;

  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-100"
      aria-live="polite"
    >
      <span className="mt-0.5 size-4 shrink-0 animate-spin rounded-full border-2 border-indigo-300 border-t-indigo-600 dark:border-indigo-700 dark:border-t-indigo-300" />
      <div>
        <p>
          Buscando «{query}» en {formatNumber(total)} jugadores… <span className="tabular-nums">{elapsed} s</span>
        </p>
        {slow && (
          <p className="mt-1 text-xs text-indigo-700 dark:text-indigo-300">
            La primera búsqueda en un ranking tan grande tarda unos {estimateSeconds(total)} s, porque hay que
            descargarlo entero. Después las búsquedas son instantáneas durante una hora.
          </p>
        )}
      </div>
    </div>
  );
}

function SearchResults({
  data,
  filters,
  scopeLabel,
  pageHref,
  limitless,
  onClear,
}: {
  data: SearchResponse;
  filters: Filters;
  scopeLabel: string;
  pageHref: (position: number) => string;
  limitless: boolean;
  onClear: () => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-zinc-500 dark:text-zinc-400" aria-live="polite">
        <span className="font-medium text-zinc-900 dark:text-zinc-100">
          {formatNumber(data.matches)} {data.matches === 1 ? "coincidencia" : "coincidencias"}
        </span>{" "}
        con «{data.query}» entre los {formatNumber(data.scanned)} jugadores · {scopeLabel}
        {data.matches > SEARCH_MAX_RESULTS && <> · se muestran las {SEARCH_MAX_RESULTS} primeras</>}.{" "}
        <ClearButton onClick={onClear} label="Volver al ranking" />
      </p>
      {data.results.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 px-4 py-10 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          Nadie en este ranking se llama así. Prueba con otra parte del nombre, otro país o «Global».
          <br />
          <span className="text-xs">La web oficial a veces solo muestra la inicial del apellido.</span>
        </div>
      ) : (
        <LeaderboardTable
          players={data.results}
          points={filters.points}
          otherRankLabel={data.otherRankLabel}
          pageHref={pageHref}
          limitless={limitless}
        />
      )}
    </div>
  );
}
