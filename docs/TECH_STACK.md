# Tech stack & conventions

This repo (`portal`) is the first app in a planned ecosystem of several
apps, each sharing the same stack and conventions. This doc is the
reference for that stack — what each app is built from, how it's scaffolded,
how it's run, and the decisions that should carry over to the next app
rather than being re-derived or re-debated each time.

If/when the ecosystem splits into one repo per app, copy this file (and
update it) into each new app's repo.

## Stack

| Layer    | Choice                                              |
| -------- | ---------------------------------------------------- |
| Frontend | Vue 3 + TypeScript, scaffolded via `create-vue`, built with Vite |
| Backend  | Spring Boot (Maven), Java 21                          |
| Layout   | One repo per app, each with a `frontend/` and `backend/` folder |

Current versions (portal, as of this writing): Vue `^3.5`, Vite `^8.2`,
TypeScript `~6.0`, Spring Boot `4.1.1`, Java `21`. Pin whatever the
Initializr/`create-vue` default is at scaffold time for a new app — don't
chase matching portal's exact versions later.

## Scaffolding a new app

Replace `<app>` below with the new app's name (lowercase, matches
`artifactId`).

**Frontend:**

```sh
npm create vue@latest frontend -- --typescript
```

Only `--typescript` is used — no router/Pinia/ESLint/testing added by
default. Add those per-app only if that app actually needs them (e.g. a
multi-page app needs `--router`); don't add them reflexively.

**Backend**, via Spring Initializr (check `https://start.spring.io/metadata/client`
first for the current default `bootVersion` — it moves, and the Initializr
only serves `.zip`s for currently-supported Spring Boot versions, not
arbitrary past ones):

```sh
curl -s https://start.spring.io/starter.zip \
  -d type=maven-project \
  -d language=java \
  -d bootVersion=<current default from metadata> \
  -d baseDir=backend \
  -d groupId=pro.teaz \
  -d artifactId=<app> \
  -d name=<app> \
  -d packageName=pro.teaz.<app> \
  -d javaVersion=21 \
  -d dependencies=web \
  -o backend.zip && unzip -q backend.zip -d . && rm backend.zip
```

- `groupId` is always `pro.teaz`.
- `artifactId`/`packageName` match the app name.
- Add more `-d dependencies=` values (comma-separated) only for what that
  app actually needs (e.g. `web,data-jpa,postgresql` if it has a database —
  portal doesn't, it only links out to other apps).

**House convention:** rename the generated main class from
`<App>Application` to plain `Application` (and its test class to
`ApplicationTests`). Keeps the entry point name uniform across every app
regardless of app name.

```sh
cd backend
mv src/main/java/pro/teaz/<app>/<App>Application.java src/main/java/pro/teaz/<app>/Application.java
mv src/test/java/pro/teaz/<app>/<App>ApplicationTests.java src/test/java/pro/teaz/<app>/ApplicationTests.java
sed -i '' 's/<App>Application/Application/g' src/main/java/pro/teaz/<app>/Application.java src/test/java/pro/teaz/<app>/ApplicationTests.java
```

Verify both halves build before moving on:

```sh
cd backend && ./mvnw -q compile
cd frontend && npm install && npm run build
```

## Running locally

No Docker for local dev — it's unnecessary overhead for a Vite dev server
and a Spring Boot app that both already hot-reload on their own. Plain:

```sh
cd backend && ./mvnw spring-boot:run
cd frontend && npm run dev
```

### IntelliJ run configurations

Checked-in run configs live in `.idea/runConfigurations/` and show up in
IntelliJ's Run dropdown automatically — no manual setup needed, since Maven
and npm run configs only need the `pom.xml` / `package.json` path, not a
pre-imported module.

Portal has three:

- **Backend (Spring Boot)** — Maven run config, goal `spring-boot:run`,
  working dir `backend/`.
- **Frontend (npm run dev)** — npm run config, script `dev`, package.json
  in `frontend/`.
- **Run All (Frontend + Backend)** — compound config launching both.

To add the same three for a new app, copy the three XML files from
`.idea/runConfigurations/`, rename them and the `name=` attributes inside,
and the `$PROJECT_DIR$/backend` / `$PROJECT_DIR$/frontend` paths stay
correct as-is as long as the new app follows the same folder layout.

Note: `.idea/workspace.xml` and a few other local-state files are
gitignored (see `.idea/.gitignore`); `.idea/runConfigurations/` is not —
it's meant to be shared via git so every clone gets the same run configs.

### Project JDK

`.idea/misc.xml` sets the project SDK to a JDK named `ms-21` at
`languageLevel="JDK_21"`, matching the backend's `java.version=21`. That
name only resolves to an actual JDK if IntelliJ's global JDK table on the
machine happens to have an SDK registered under that exact name. On a
different machine (or if IntelliJ still shows "Project JDK is not
specified"), open **Project Structure → Project** and point it at any
locally installed JDK 21 — the name is cosmetic, the version is what
matters.

## Frontend conventions

- **Visual style**: simple over decorative, functionality/usability first —
  no rounded corners, no emoji (Lucide icons via a name-based wrapper instead),
  IBM Plex Sans as the house typeface, every layout designed to work at
  mobile widths and at a half-desktop-screen width, not just full desktop.
  This applies to every app, not just portal. Full guide, including the
  reasoning, the icon/token mechanics, and the mobile/container-query
  convention: `teaz_pro/docs/STYLE_GUIDE.md` in the hub repo.
- **Theming**: every themeable value is a CSS custom property, loaded from
  `@teeetime/teaz-pro-ui/themes.css` (imported in `frontend/src/assets/main.css`
  — portal keeps no local copy), scoped per theme under
  `:root[data-theme="..."]`. Three themes exist today: `light`, `dark`,
  `dark-blue`. Components never hardcode a color. Full token reference and
  the checklist for adding a theme/token: `teaz_pro/docs/COLOR_SCHEMES.md`.
- **Reusable layout primitives**: generic, app-agnostic components (`GridLayout`
  + `GridItem`, `TopBar`, `Avatar`, tiles, `Icon`) live in the shared
  `teaz_pro_ui` library, not in this repo — portal only imports them (see
  `teaz_pro/docs/UI_LIBRARY.md`). They're kept free of any app-specific
  knowledge on purpose. When building a new generic UI piece, ask "does this
  know anything about what app it's in?" — if yes, that knowledge belongs in
  a wrapper component (e.g. portal's own `AppTile`-style tiles under
  `frontend/src/components/dashboard/`) or a slot, not the primitive itself.
  See `teaz_pro_ui`'s `src/components/grid/README.md` for a worked example,
  including its container-query-driven phone mode.
- Scaffolding note: `create-vue`'s default boilerplate (welcome page, demo
  icons, Vue-green theme in `base.css`) gets deleted, not kept around — it
  isn't part of this stack's conventions.

## Auth

Login/access is a separate, dedicated app/entry point in the ecosystem —
individual apps like portal don't implement their own login screen. Until
that app (backed by Keycloak) exists, secure pages/endpoints with a mock
auth layer instead of skipping auth entirely or wiring a premature real
integration:

- Frontend: a stub auth guard/composable standing in for "is logged in /
  who is the user" — isolated so it's a clean swap for the real Keycloak
  client later.
- Backend: a permissive/stub Spring Security config playing the same role
  for API endpoints.

Keep the mock clearly labeled (e.g. `mockAuth`/`MockSecurityConfig`) so it's
easy to find and rip out.

## Deployment (planned, not yet built)

Target shape for when any app actually needs deploying:

- One server hosts every app in the ecosystem.
- Each app gets its own subdomain (e.g. `portal.teaz.pro`,
  `inventory.teaz.pro`); a single shared **Traefik** instance on the server
  routes by `Host` header to whichever app's containers claim it. Traefik
  was the pick over hand-written Nginx server blocks specifically because
  adding the next app means adding Docker labels to its own compose file,
  not editing a shared proxy config.
- Apps don't run their own reverse proxy — just join the shared Docker
  network and label their containers with their subdomain.
- No database unless an app actually needs one. If it does: one shared
  Postgres server on the VPS (compose project in `/opt/teazpro/postgres`),
  but every app gets its **own database and own user** (named after the app,
  owner of its database, no superuser rights), created once by hand on that
  server. Apps don't run their own Postgres container. Portal has one for
  each user's customized dashboard layout.
  - The backend joins the external Docker network `db` (internal) and
    connects to `jdbc:postgresql://postgres:5432/<app>`.
  - Credentials only via `.env`: `SPRING_DATASOURCE_URL`,
    `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`.
  - Schema only through Flyway migrations in the app; never
    `ddl-auto=update` in production.
  - Never read another app's database; use its API.
  - Local dev stays Docker-free: H2 in PostgreSQL mode. `teaz_pro_study`
    is the reference, including the exact setup commands in its README.

This was prototyped once for portal (Dockerfiles + a 3-file compose split
for local/prod) and deliberately removed — don't rebuild it until an app is
actually being deployed. Local dev should stay Docker-free regardless of
how deployment ends up looking.
