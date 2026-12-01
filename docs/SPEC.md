# Visualizador de Championship Points (Pokémon TCG): especificación original

> Especificación inicial del proyecto, tal como se escribió (22-11-2026). Las decisiones y cambios posteriores están en `CLAUDE.md`.

## Objetivo
Página web para visualizar el leaderboard de Championship Points (CP) de Pokémon TCG: ver jugadores, su posición y sus puntos.
**Fase actual: prototipo de solo lectura.** No hay base de datos ni persistencia. Los datos se piden en directo a la API y se muestran.

Nombre del proyecto: provisional (no usar "Pokémon" en el nombre ni en el dominio, es marca registrada).

## Stack
- **Next.js (App Router) + TypeScript + Tailwind CSS**
- Un solo proyecto: el frontend y un Route Handler que hace de proxy a la API.
- Sin base de datos, sin ORM, sin autenticación.

## Fuente de datos
API interna (no documentada ni oficial) que usa el leaderboard de championships.pokemon.com:

```
GET https://api.play.pokemon.com/services/spar/leaderboards/
  ?product=tcg
  &region=global
  &region_type=global
  &division=masters
  &period=1c13d02f09f3f0713f7e41986bef2f36
  &page_size=200
  &page=1
  &point_type=championship
  &sort_by=ranking_order:asc
```

### Parámetros
| Parámetro | Valor conocido | Notas |
|---|---|---|
| product | `tcg` | |
| region / region_type | `global` / `global` | Hay filtros por zona y país, pero sus valores están sin confirmar |
| division | `masters` | Probablemente también `juniors` y `seniors` (sin confirmar) |
| period | `1c13d02f09f3f0713f7e41986bef2f36` | Hash de la temporada actual. Por ahora va fijo en una constante de configuración |
| page_size | `200` | |
| page | `1..N` | |
| point_type | `championship` | Probablemente también `play` (sin confirmar) |
| sort_by | `ranking_order:asc` | |

### Respuesta (ejemplo recortado)
```json
{
  "results": [
    {
      "ranking_id": "22a92d68-6ecd-4a6d-98b4-738093751406",
      "region": "global",
      "region_type": "global",
      "division": "masters",
      "product": "tcg",
      "period": "1c13d02f-09f3-f071-3f7e-41986bef2f36",
      "rank": 1,
      "ranking_order": 0,
      "primary_point_type": "championship",
      "primary_point_total": 977,
      "secondary_point_type": "play",
      "secondary_point_total": 17,
      "calculation_date": "2026-11-21T09:49:28.941Z",
      "player_country": "AUS",
      "player_country_code": "AU",
      "display_name": "Brent Tonisson"
    }
  ],
  "count": 39235,
  "next": "https://api.play.pokemon.com/services/spar/leaderboards/?division=masters&page=2&...",
  "previous": null,
  "run_time": "2026-11-21T09:54:37.134Z"
}
```

### Cosas a tener en cuenta
- `primary_point_total` = Championship Points. `secondary_point_total` = Play! Points.
- **Empates**: `rank` se repite (p. ej. 74, 74, 76). `ranking_order` es único: úsalo como `key` en React y para ordenar.
- No hay un ID de jugador estable. `ranking_id` es el del registro del ranking.
- `count` ≈ 39.000 jugadores en Masters, unas 197 páginas de 200. **No descargar todas las páginas de golpe**: paginar bajo demanda.
- `calculation_date` / `run_time` dicen cuándo se recalculó el ranking. Mostrar "Actualizado el …" en la UI.
- `display_name` puede traer espacios sobrantes o mayúsculas raras: hacer `trim()` y no cambiar nada más.
- Es una API no oficial: puede cambiar o fallar. Gestionar errores y mostrar un mensaje claro.

## Arquitectura
- **Proxy obligatorio**: la API seguramente bloquea CORS desde el navegador. Crear `app/api/leaderboard/route.ts`, que reciba `division`, `page` y `pageSize`, llame a la API desde el servidor y devuelva el JSON **normalizado**:
  ```ts
  type Player = {
    order: number;        // ranking_order
    rank: number;
    name: string;         // display_name.trim()
    country: string;      // player_country_code (ISO-2)
    cp: number;           // primary_point_total
    playPoints: number;   // secondary_point_total
  };
  type LeaderboardPage = {
    players: Player[];
    total: number;        // count
    page: number;
    hasNext: boolean;
    calculatedAt: string; // calculation_date del primer resultado o run_time
  };
  ```
- Validar los parámetros en el proxy (division en una lista permitida, page ≥ 1, pageSize ≤ 200).
- Caché solo en memoria y temporal, con `fetch(url, { next: { revalidate: 3600 } })` para no repetir peticiones. Nada de ficheros ni base de datos.
- Mandar un `User-Agent` normal y no hacer peticiones en bucle.
- Tipos en `lib/types.ts`, cliente de la API en `lib/leaderboard.ts`.

## Funcionalidades del prototipo
1. **Tabla de jugadores**: posición, bandera + país, nombre, CP y Play! Points.
2. **Paginación**: anterior / siguiente y número de página, con 50 o 100 jugadores por página. Mostrar "X de 39.235 jugadores".
3. **Selector de división**: Masters por defecto. Si Juniors o Seniors devuelven error, deshabilitar esa opción.
4. **Búsqueda por nombre** dentro de la página cargada (filtro en el cliente). Avisar de que solo busca en la página actual.
5. **Filtro por país** dentro de la página cargada (desplegable con los países presentes).
6. **Top 3 destacado** arriba (oro, plata, bronce) cuando se está en la página 1.
7. **Indicador de corte (opcional)**: una línea en la tabla en un umbral de CP configurable (p. ej. la invitación al Mundial). El valor va en una constante, no se calcula.
8. Estados de **carga** (skeleton), **error** (con botón de reintentar) y **vacío**.
9. "Actualizado el …" con `calculatedAt`, en formato `es-ES`.

## UI
- Responsive: en móvil, cards o una tabla con menos columnas (posición, nombre, CP).
- Modo oscuro según la preferencia del sistema.
- Banderas con emoji generado a partir del código ISO-2 (sin dependencias).
- Números con `toLocaleString('es-ES')`.
- Textos de la interfaz en español.
- Pie de página: "Datos de Play! Pokémon. Proyecto no oficial, sin relación con The Pokémon Company."

## Fuera de alcance (por ahora)
- Base de datos, históricos, gráficas de evolución.
- Búsqueda global entre todas las páginas.
- Cuentas de usuario, favoritos.
- Cálculo propio de CP a partir de torneos.

## Convenciones
- TypeScript estricto, sin `any`.
- Componentes pequeños en `components/` (LeaderboardTable, Pagination, DivisionSelect, SearchBar, CountryFilter, Podium).
- Server Components donde se pueda. Client Components solo para los filtros y la paginación interactiva.
- Antes de dar algo por terminado: `npm run lint` y `npm run build` sin errores.
