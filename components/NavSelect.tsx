"use client";

import { Fragment } from "react";
import { useRouter } from "next/navigation";

export type NavOption = { value: string; label: string; href: string; disabled?: boolean };
export type NavGroup = { label?: string; options: NavOption[] };

type Props = {
  id: string;
  label: string;
  value: string;
  /** Opciones con el enlace ya calculado en el servidor. */
  groups: NavGroup[];
  disabled?: boolean;
  className?: string;
};

/** Desplegable que navega al enlace de la opción elegida. */
export function NavSelect({ id, label, value, groups, disabled, className = "" }: Props) {
  const router = useRouter();
  const hrefs = new Map(groups.flatMap((g) => g.options.map((o) => [o.value, o.href] as const)));

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const href = hrefs.get(e.target.value);
          if (href) router.push(href);
        }}
        className={`h-9 rounded-lg border border-zinc-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 ${className}`}
      >
        {groups.map((g, i) => {
          const options = g.options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ));
          return g.label ? (
            <optgroup key={g.label} label={g.label}>
              {options}
            </optgroup>
          ) : (
            <Fragment key={i}>{options}</Fragment>
          );
        })}
      </select>
    </div>
  );
}
