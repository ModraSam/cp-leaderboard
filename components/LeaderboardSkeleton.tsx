export function LeaderboardSkeleton({ rows = 12, podium = false }: { rows?: number; podium?: boolean }) {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Cargando ranking">
      <div className="h-4 w-64 rounded bg-zinc-200 dark:bg-zinc-800" />
      {podium && (
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
          ))}
        </div>
      )}
      <div className="flex gap-3">
        <div className="h-10 flex-1 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="hidden h-10 w-60 rounded-lg bg-zinc-200 sm:block dark:bg-zinc-800" />
      </div>
      <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
        <div className="h-9 bg-zinc-100 dark:bg-zinc-900" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-t border-zinc-100 px-3 py-3 dark:border-zinc-800/70">
            <div className="h-3 w-8 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-3 flex-1 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="hidden h-3 w-24 rounded bg-zinc-200 sm:block dark:bg-zinc-800" />
            <div className="h-3 w-12 rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
        ))}
      </div>
    </div>
  );
}
