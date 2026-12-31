# AGENTS.md – context for AI coding assistants

> This file tells AI tools (Claude, Copilot, Cursor, ChatGPT...) how this project is built.
> Read it completely before suggesting or writing code. Keep it up to date in every milestone.

## Project

**PokéPlanner** – a single-page application where Pokémon trainers build teams for a specific
game and see what the team is weak to (IT 2001 Web Programming course project, student: Adi Golos).

Access levels:

- **Guest** (not logged in): browse the Pokédex and read public teams, analyses and comments – read only.
- **Trainer** (registered user): everything a guest can do, plus manage own teams and members, comment on
  public teams, edit own profile, change own password and delete own account.
- **Admin**: can read every team, member and comment, including private data; delete any whole team or
  comment; and manage users, roles and catalog data. Admins can manage their own teams, members and
  comments, but cannot edit another user's team, members or comment.

Admins are moderators, not impersonators. They can read every team, member and comment, delete any
whole team or comment, and make changes to their own teams, members and comments. They cannot edit
another user's team, members or comment. A member can never be moved to another team. Creating a
team or comment always uses the authenticated user as its owner or author; body `user_id` values are
ignored.

Guest is **not** a database role. Roles are `trainer` and `admin` (enum on `users.role`).
New registrations are always `trainer`.

| Endpoint / action | Guest | Trainer | Admin |
| --- | --- | --- | --- |
| Read a public team, its members, comments and analysis | yes | yes | yes |
| Read a private team, its members, comments and analysis | no | own team only | yes |
| Read a member/comment by ID | no | follows parent team visibility | follows parent team visibility |
| Create a team or comment | no | as self; comments on public teams | as self; comments on public teams |
| Add/edit/delete/swap team members | no | own teams only | own teams only; no transfers |
| Edit a team | no | own only | own only |
| Delete a team | no | own only | any team |
| Edit a comment | no | own only | own only |
| Delete a comment | no | own only | any comment |
| Global team/member/comment lists and all-user team/comment lists | no | no | yes |
| Create a user account | no | no | yes |
| Read or update user records | no | own account | any account |
| Change password | no | own account only | own account only |
| Delete an account | no | own account | other accounts only; cannot delete self |
| Change a user's role | no | no | any other user; cannot change own role |
| Manage catalog data (Pokémon, games, types and type chart) | no | no | yes |

## Technology stack

- **Frontend:** HTML5, CSS3, JavaScript, jQuery 3, Bootstrap 5 (Bootswatch **Darkly** theme),
  spapp, DataTables, Toastr, Highcharts, jQuery Validation.
  No frameworks (React/Vue/Angular are NOT allowed).
- **Backend:** PHP 8.4.1+, FlightPHP 3, MySQL, JWT for authentication. No other PHP framework.
- **Database:** MySQL 8.
- **External API:** PokéAPI (https://pokeapi.co), cURL
- **Local development:** PHP built-in server (`server.php`) with MySQL.
- **Production:** rootless Podman containers (Apache + PHP 8.4, MySQL 8.4, cloudflared) on a Rocky Linux server, published
  only through a Cloudflare tunnel. Never publish container ports. `server.php` and `backend/.htaccess` must allow and block the same paths.
- **API Documentation** Swagger-php 6, Swagger UI

## Folder structure

```
server.php           PHP built-in server router for /frontend/ and /backend/
Dockerfile           production image of the app
deploy/              apache.conf, quadlet/ (container services), deploy.sh (run on the Mac), server/ (setup, backup, restore)
frontend/            static SPA – HTML, CSS and JavaScript
  index.html         app shell; each <section> in <main id="spapp"> is one view
  views/             HTML templates loaded by spapp
  css/               spapp.css (view switching), style.css (all other site styles)
  js/app.js          routing, navbar and view guards
  js/lib/            jquery.spapp.js
  js/components/     shared UI components
  js/pages/          *-page.js initializers for connected views
  js/services/       rest-client.js and *-service.js API clients
  assets/img/
backend/             FlightPHP REST API
  index.php          API entry point
  .htaccess
  composer.json
  composer.lock
  phinx.php
  config/            config.example.php (committed), config.php (not committed)
  rest/routes/       FlightPHP route declarations
  rest/services/     business logic
  rest/dao/          PDO data access
  middleware/        auth, optional auth, role checks, request logging and errors
  public/v1/docs/    OpenAPI paths, Swagger UI and setup
  bin/               command-line scripts (create_admin.php)
  utils/             validation, logging, HTTP and exception helpers
  logs/              info.log / error.log (ignored, not committed)
  vendor/            Composer dependencies (not committed)
database/            schema, seed data, PokéAPI CSVs and JSON response cache
docs/                ERD (erd.md + erd.png), AI_LOG.md
```

Frontend naming and responsibilities: `js/pages/*-page.js` has an `init()` function for its view;
`js/services/*-service.js` handles one backend entity. `rest-client.js` provides shared HTTP behavior.
Only service files and `rest-client.js` call the backend. `app.js` handles routing, navbar and guards;
shared UI behavior belongs in `js/components/`.

Form validation: every form with rules uses `PokePlannerFormValidation.attach()` from `js/components/form-validation.js`.
Simple rules are HTML attributes; the rest are in its `RULES`, keyed by the input's `name`. Client rules mirror
`Validator.php` and the services, and the backend always repeats them. When a rule changes, change both sides.
Views contain no inline scripts or `on...` attributes, because the production Content-Security-Policy blocks them.

Middleware and logging:

- `AuthMiddleware` validates the bearer JWT and returns 401 when authentication is missing or invalid.
- `OptionalAuthMiddleware` allows an absent token on public reads, but validates a token if supplied.
- `RoleMiddleware` restricts authenticated users by role and returns 403 when the role is not allowed.
- `SecurityHeadersMiddleware` adds `nosniff`, `X-Frame-Options`, `Referrer-Policy` and `Cache-Control: no-store` to API responses.
- `RequestLogMiddleware` records method, path, status, user, role and duration in `backend/logs/info.log`.
- `ErrorMiddleware` returns JSON errors and logs 401, 403 and server errors to `backend/logs/error.log`.
  `Logger` sanitizes control characters; log files are ignored by Git.

## Views (one `<section>` in `index.html` per view)

| Section id          | File                          | Who                                                                                        | Status                                    |
| ------------------- | ----------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------- |
| `home` (last)       | `home.html`                   | everyone                                                                                   | connected: featured Pokémon and public teams |
| `pokedex`           | `pokedex.html`                | everyone; live details for trainers and admins                                            | connected DataTable, search and filters   |
| `teams`             | `teams.html`                  | Your teams (trainer/admin); public teams (everyone)                                       | connected lists and team forms            |
| `analysis`          | `analysis.html`               | everyone; owner-only edit controls; admins can delete other users' teams                  | connected analysis, members and comments  |
| `profile`           | `profile.html`                | trainer, admin                                                                             | connected profile, username/password and account actions |
| `admin`             | `admin.html`                  | admin only (Users, Games, Types, Pokémon, Type chart, Teams, Comments, Team members)       | connected admin panel; backend enforces access |
| `login`, `register` | `login.html`, `register.html` | guests                                                                                     | connected authentication forms           |
| `error_404`         | `404.html`                    | everyone                                                                                   | static not-found view                     |

Hiding a menu item or button is only cosmetic. Access is enforced by the backend (401 / 403), never only in the UI.

## Database (8 tables)

`users`, `games`, `types`, `type_effectiveness`, `pokemon`, `teams`, `team_members`, `comments`
(see `docs/erd.md`):

- One modern type chart for all games; Pokémon are species only (no regional forms).
- A Pokémon can be used in a game only if `pokemon.generation <= games.generation`.
- The seed contains all 9 generations (1025 Pokemon, 37 games). Duplicate Pokémon in one team are allowed. Slots are 1–6.
- The API requires teams to contain 1–6 members: creation validates the count transactionally, and deleting the last member is rejected.
- `teams.challenge` is free text (e.g. Nuzlocke). Avatar = sprite of the user's favorite Pokémon (no upload).
- `type_effectiveness` has a composite primary key, so it does not use the generic `getById`.

## External API rules (PokéAPI)

- Called only from the backend, only for logged-in users, with a **5 second timeout**.
- Success → `info.log`. Failure → `error.log` and a friendly "details temporarily unavailable" fallback.
- The app must keep working (stored stats, teams, analysis) when PokéAPI is down.
- Responses are cached in the filesystem JSON file `database/pokemon_details.json`, not in MySQL tables.

## Rules the AI must follow

1. Never mix backend and frontend code. No PHP in `frontend/`, no HTML output from `backend/`.
2. Keep the existing code style. Do not introduce new libraries without asking.
3. Explain every change so that the student can defend it without AI help. Work in small steps.
4. Never claim something works without it having been tested; say what was and was not checked.
5. The repository is public. Never commit the admin's email, password or password hash; `create_admin.php` creates that account.
