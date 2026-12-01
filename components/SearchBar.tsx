"use client";

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** Buscar en todo el ranking (Intro o botón). */
  onSubmit: () => void;
  canSubmit: boolean;
  submitLabel: string;
};

export function SearchBar({ value, onChange, onSubmit, canSubmit, submitLabel }: Props) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) onSubmit();
      }}
    >
      <label htmlFor="search" className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
        Buscar por nombre{" "}
        <span className="font-normal">(al escribir, en esta página; con Intro, en todo el ranking)</span>
      </label>
      <div className="flex gap-2">
        <input
          id="search"
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Nombre del jugador…"
          autoComplete="off"
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex shrink-0 items-center rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="max-w-48 truncate">{submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
