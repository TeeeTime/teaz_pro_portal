# teaz_pro_portal
Teaz Pro Portal, at `https://portal.teaz.pro`.

Monorepo: `frontend/` (Vue 3 + TypeScript) and `backend/` (Spring Boot, `pro.teaz:portal`).

Stack, conventions, style guide and color tokens shared by every Teaz app
live in **`teaz_pro`**: start with `docs/TECH_STACK.md` there. This
README only covers what is specific to portal.

## Running locally

```sh
cd backend && ./mvnw spring-boot:run
cd frontend && npm run dev
```

- **No Docker, no database install:** the backend uses a file-based H2
  database in PostgreSQL mode (`backend/data/`, gitignored). Delete that
  folder for a fresh start.
- Tests: `./mvnw test` in `backend/`, `npm test` in `frontend/` (layout
  logic only).

Or use the IntelliJ run configs in `.idea/runConfigurations/`:
**Backend (Spring Boot)**, **Frontend (npm run dev)** and
**Run All (Frontend + Backend)**. Locally, auth is mocked on both sides, so
no Keycloak is needed.

## Shared UI

`TopBar`, `GridLayout`/`GridItem`, `Icon`, the dashboard tiles, `useTheme()`
and the theme tokens come from **`teaz_pro_ui`**
(`@teeetime/teaz-pro-ui`, installed from GitHub, pinned to a tag in
`frontend/package.json`). Only portal-specific pieces stay here (the
tiles that know another app's data, the mock data, the dashboard view). To pick up a new
release: `npm install github:TeeeTime/teaz_pro_ui#v<version>` in
`frontend/` (editing the tag and running a plain `npm install` keeps the
old version from the lock file).

## Tiles and the customizable layout

Every user can rearrange their portal: **Edit portal** in the profile menu
opens edit mode, where tiles are added (from a sheet listing every tile
type, with a preview per size), removed, dragged to another place and
resized (drag the corner handle, or tap the size button to step through the
allowed sizes; keyboard: arrows move, Shift+arrows resize, Delete removes).
**Done** saves, **Cancel** drops the changes, **Reset** goes back to the
default. Up to 40 tiles; a type may appear more than once.

How it fits together (`frontend/src/tiles/`):

- **A layout is an ordered list of tiles with sizes**, like iOS's Control
  Center, not free x/y positions: moving a tile changes its place in the
  list, and the grid's dense flow fills around it, so there are never gaps.
  The same list drives every screen: the desktop grid (5 square columns),
  tablets (3) and phones (6 narrow columns, 56px rows), each tile at the
  size its type gives it there.
- **`registry.ts`** defines every tile type: name, icon, app link, role
  rule, and its **allowed sizes** (in desktop cells). That one list is the
  whole constraint: minimum, maximum, aspect ratio (Time: 1×1, 2×1, 2×2;
  Performance: at least 2 wide) and steps; resizing only ever lands on these.
  Per type also: `phoneSize` / `tabletSize` (the size translated to those
  grids), `density` (compact / regular / expanded, so small tiles show
  less), its data source, and how it renders. Lists that may not fit page
  (Status, Study) or show what fits plus "+n more" (Calendar, Transit).
- **`defaultLayout.ts`** is the layout everyone gets until they customize
  it. It is never copied into anyone's stored layout, so users on the
  default always see its current version. A type added to it later is
  appended once to layouts that were customized (`knownTypes`), and
  removing it there sticks. Its comment shows the resulting grid.
- **`layout.ts`** sanitizes whatever is loaded against this build's
  registry: unknown types dropped, sizes snapped to the nearest allowed
  one, limits enforced.
- The layout is stored per user by the backend:
  `GET` / `PUT` / `DELETE /api/portal/layout` (404 = default), keyed by the
  token's subject (`backend/.../layout/`, see Database). In `npm run dev`
  without the backend, it falls back to localStorage.
- Each data source polls only while a tile that needs it is on the page
  (`components/portal/DataSource.vue`), once however many such tiles there
  are.
- Drag, resize and keyboard editing are generic and live in teaz_pro_ui
  (`useGridEditor`, `TileEditChrome`, `Sheet`, `packDense`).

To add a tile type: a definition in `registry.ts`, optionally an entry in
`DEFAULT_TILES`, and if it fetches, a data source in `types.ts` and
`DataSource.vue`. `npm test` checks every default size is allowed.

## Status tile

The dashboard's Status tile shows every app's health from Teaz Pulse
(`GET https://pulse.teaz.pro/api/health` with the user's token, refreshed
every minute, worst first). Set by `VITE_PULSE_URL` in `.env.production`;
in `npm run dev` it's unset and the tile shows mock rows. Pulse must list
`https://portal.teaz.pro` in `pulse.cors.allowed-origins` (it does).

## Study tile

First row, fourth column (1x1): the learner's Study courses with progress in
percent, from `GET https://study.teaz.pro/api/overview` (refreshed every 5
minutes). Set by `VITE_STUDY_URL` in `.env.production`; in `npm run dev` the
tile shows mock rows. Users without the realm role `study-user` get a
non-clickable "no access" tile instead, and portal doesn't call Study for
them. Study must list `https://portal.teaz.pro` in
`study.cors.allowed-origins` (it does).

## Transit tile

Second row, fourth column (1x1): the user's stop and its next departures
from `GET https://transit.teaz.pro/api/board` (refreshed every minute), as
many as fit the tile, with delays and cancellations and the data
attribution the license asks for. Users without a stop get "Pick your stop
in Transit."; the tile opens Transit. Set by `VITE_TRANSIT_URL` in
`.env.production`; in `npm run dev` the tile shows mock rows. No role
needed. Transit must list `https://portal.teaz.pro` in
`transit.cors.allowed-origins` (it does). The tile
(`components/dashboard/TransitTile.vue`) stays in portal, as it knows
Transit's data.

## Time tile

First row, first column (1x1): the current time with seconds and today's
date, from the device's own clock and time zone. Nothing is fetched; it ticks
on each full second (`components/dashboard/TimeTile.vue`). No app behind it,
so it isn't clickable.

## Fitness tiles

Two tiles from Teaz Fitness (the user's Strava runs), both opening Fitness:

- **Latest run** (1x1 or 2x1): name, date, distance,
  pace and moving time from `GET https://fitness.teaz.pro/api/activities/running/latest`.
- **Weekly km** (1x1 numbers only, 2x1 six weeks, 2x2 or 3x2 twelve): this week's
  and last week's kilometers and a bar per week for the last 12 weeks
  (current week in the accent color) from
  `GET https://fitness.teaz.pro/api/activities/running/weekly?weeks=12`.

Both refresh every five minutes and show "Powered by Strava". Users
without a linked Strava account get "Connect Strava in Fitness.". Set by
`VITE_FITNESS_URL` in `.env.production`; in `npm run dev` the tiles show
mock data. No role needed. Fitness lists `https://portal.teaz.pro` in
`fitness.cors.allowed-origins`. Data in `data/fitnessRuns.ts`, tiles in
`components/dashboard/FitnessLatestTile.vue` and `FitnessWeeklyTile.vue`.
Their default positions come from `tiles/defaultLayout.ts`.

## Calendar tile

Third row, first and second column (2x1): the user's events today from
`GET https://calendar.teaz.pro/api/events/today` (refreshed every five
minutes and right after midnight), drawn like Teaz Calendar's own views:
each event in its iCloud calendar's color, all-day events first, past
events faded. As many as fit;
when that's not all, the ones that are over go first and "+n more" counts the
rest. Users without a connected Apple calendar get "Connect your Apple
calendar in Calendar."; the tile opens Calendar. Set by `VITE_CALENDAR_URL`
in `.env.production`; in `npm run dev` the tile shows mock events. No role
needed. Calendar lists `https://portal.teaz.pro` in
`calendar.cors.allowed-origins`. Data in `data/calendarToday.ts`, tile in
`components/dashboard/CalendarTile.vue`.

## Performance tile

Third row, third to fifth column (3x1): the server's CPU and memory over
the last hour from Teaz Pulse (`GET https://pulse.teaz.pro/api/load`,
refreshed every 30 seconds), all four lines on one chart. Both are a share
of the server on one 0–100% axis (CPU of all cores, memory of its RAM).
Color is the measure (CPU accent blue, memory orange), line style whose
it is (solid the whole server, dashed the Teaz containers). The legend
shows the latest values, or those under the cursor while hovering; the
header the server's size. Any logged-in user sees the chart (Pulse allows
it); only users with `pulse-admin` can click through to Pulse's
Performance view. Set by `VITE_PULSE_URL` in `.env.production`; in
`npm run dev` the tile shows a made-up hour. Data in `data/pulseLoad.ts`,
tile in `components/dashboard/PerformanceTile.vue`. Memory's orange is set
in the tile per theme, as `themes.css` has no chart colors yet.

## Auth

- Frontend `frontend/src/auth/`: Keycloak (`.env.production`: `auth.teaz.pro`,
  realm `teazpro`, client `portal`) in builds, mock user in `npm run dev`.
- Backend `backend/src/main/java/pro/teaz/portal/security/`: Bearer JWT
  required with the `prod` profile, everything permitted otherwise.

Keycloak client setup: see the Auth section in `teaz_pro/docs/TECH_STACK.md`.

## Database

Portal uses the shared Postgres server on the VPS (`/opt/teazpro/postgres`),
reached over the external Docker network `db`, with its **own database
`portal` and own user `portal`** (owner of that database, no superuser
rights). It never reads another app's database.

- Schema: Flyway migrations in `backend/src/main/resources/db/migration`.
- Connection only from the environment: `SPRING_DATASOURCE_URL`,
  `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` in `.env`.
- `portal_layout` holds each customized layout (JSON, one row per user). No
  row means the user gets the default layout.

## Deployment

Once, on the Postgres server: create the user and database, exactly as in
`teaz_pro_study`'s README ("First deploy"), with `portal` instead of
`study`. Then `.env` next to `compose.yml` (gitignored):

```sh
SPRING_DATASOURCE_URL=jdbc:postgresql://postgres:5432/portal
SPRING_DATASOURCE_USERNAME=portal
SPRING_DATASOURCE_PASSWORD=<the password given to the portal role>
```

Then, as for every app:

```sh
git pull && docker compose up -d --build
```

`compose.yml` routes `portal.teaz.pro` to the frontend (nginx) and
`portal.teaz.pro/api/*` to the backend, via the shared Traefik (network
`proxy`, cert resolver `le`). The backend also joins the external network
`db` for Postgres.
