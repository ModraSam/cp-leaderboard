"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 px-6 py-10 text-center dark:border-rose-900/60 dark:bg-rose-950/30"
    >
      <h2 className="text-lg font-semibold text-rose-800 dark:text-rose-200">No se pudo cargar el ranking</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-rose-700 dark:text-rose-300">
        Los datos vienen de una API no oficial de Play! Pokémon que puede fallar o cambiar sin aviso. Prueba de
        nuevo en unos segundos.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-5 inline-flex h-9 items-center rounded-lg bg-rose-600 px-4 text-sm font-medium text-white hover:bg-rose-700"
      >
        Reintentar
      </button>
    </div>
  );
}
