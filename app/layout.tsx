import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Color_Emoji } from "next/font/google";
import "./globals.css";
import { ThemeToggle, themeInitScript } from "@/components/ThemeToggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Solo para las banderas: Windows no trae emojis de bandera.
// Google Fonts la sirve troceada por rangos, así que solo se descargan los glifos usados.
const notoEmoji = Noto_Color_Emoji({
  variable: "--font-noto-emoji",
  weight: "400",
  subsets: ["emoji"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Ranking de Championship Points",
  description:
    "Ranking de Championship Points y Play! Points de JCC, VGC y GO, con búsqueda de jugadores. Datos públicos de Play! Pokémon.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${notoEmoji.variable} h-full antialiased`}
      // El script del <head> pone data-theme antes de hidratar.
      suppressHydrationWarning
    >
      <head>
        {/* Aplica el tema guardado antes de pintar, para que no haya destello. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-zinc-200 dark:border-zinc-800">
          <div className="mx-auto flex max-w-5xl items-start justify-between gap-4 px-4 py-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                JCC · VGC · GO
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
                Ranking de Championship Points
              </h1>
            </div>
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-zinc-200 dark:border-zinc-800">
          <p className="mx-auto max-w-5xl px-4 py-5 text-xs text-zinc-500 dark:text-zinc-400">
            Datos de Play! Pokémon. Proyecto no oficial, sin relación con The Pokémon Company.
          </p>
        </footer>
      </body>
    </html>
  );
}
