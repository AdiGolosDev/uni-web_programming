# AGENTS.md – context for AI coding assistants

> This file tells AI tools (Claude, Copilot, Cursor, ChatGPT...) how this project is built.
> Read it completely before suggesting or writing code. Keep it up to date in every milestone.

## Project

**PokéPlanner** – a single-page application where Pokémon trainers build teams for a specific
game and see what the team is weak to (IT 2001 Web Programming course project, student: Adi Golos).

Access levels:

- **Guest** (not logged in): browse the Pokédex, public teams, team analyses and comments – read only.
- **Trainer** (registered user): everything a guest can do, plus create/edit/delete own teams, choose the
  Pokémon in each slot, comment, edit own profile, and open live Pokémon details from the external PokéAPI.
- **Admin**: everything a trainer can do, plus manage Pokémon, games, the type chart, users and comments.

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
| Manage users/roles and catalog data | no | no | yes |

## Technology stack

- **Frontend:** HTML5, CSS3, JavaScript, jQuery 3, Bootstrap 5 (Bootswatch **Darkly** theme),
  spapp, DataTables, Toastr, Highcharts.
  No frameworks (React/Vue/Angular are NOT allowed).
- **Backend:** PHP 8.4.1+, FlightPHP 3, MySQL, JWT for authentication. No other PHP framework.
- **Database:** MySQL 8.
- **External API:** PokéAPI (https://pokeapi.co), cURL
- **Local server:** XAMPP (Apache + MySQL).
- **API Documentation** Swagger-php 6, Swagger UI

## Folder structure

```
frontend/            static SPA – only HTML, CSS and JS
  index.html         app shell, every <section> in <main id="spapp"> is one view
  views/             HTML templates loaded by spapp
  css/               spapp.css (from the course, unchanged except the animation), style.css (our styles)
  js/                app.js, lib/jquery.spapp.js (from the course), components/, pages/, services/
  assets/            images (img/)
backend/             REST API – only PHP
  index.php          entry point (plain "hello world" JSON in M1, FlightPHP from week 05)
  config/            config.example.php (committed), config.php (NOT committed)
  rest/routes/       presentation layer – FlightPHP routes
  rest/services/     business logic layer
  rest/dao/          data access layer (PDO)
  middleware/        request logger, error handler, auth (401), role check (403)
  public/v1/docs/
    paths/           API documentation paths
    swagger.php
    index.html
    doc_setup.php
  logs/              info.log / error.log (NOT committed)
  utils/             utility files
  vendor/            NOT committed
database/
  pokeapi_csv/
  import_data.py
  pokeplanner.sql
  pokemon_details.json
docs/                ERD (ERD.md + erd.png), AI_LOG.md
```

Frontend scripts are separated by responsibility: only service files and `rest-client.js` call the
backend; each `js/pages/` script initializes its view after spapp loads it; shared UI behavior belongs
in `js/components/`.

## Views (one `<section>` in `index.html` per view)

| Section id          | File                          | Who                                                                                        | Status                                    |
| ------------------- | ----------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------- |
| `home` (last)       | `home.html`                   | everyone                                                                                   | static draft                              |
| `pokedex`           | `pokedex.html`                | everyone (live PokéAPI details: trainers only)                                             | static draft, becomes a DataTable         |
| `teams`             | `teams.html`                  | tabs: **Your teams** (trainer/admin), **Public teams** (everyone)                          | static draft                              |
| `analysis`          | `analysis.html`               | everyone; owner-only Change buttons                                                        | static draft (one sample team)            |
| `profile`           | `profile.html`               | trainer, admin                                                                             | connected: edit bio, favorite Pokémon, current game; delete own account |
| `admin`              | `admin.html`                  | admin only (tabs: Users, Games, Types, Pokémon, Type chart, Teams, Comments, Team members) | connected admin panel; backend enforces access |
| `login`, `register` | `login.html`, `register.html` | guests                                                                                     | static draft                              |
| `error_404`         | `404.html`                    | everyone                                                                                   | done                                      |

Hiding a menu item or button is only cosmetic. Access is enforced by the backend (401 / 403), never only in the UI.

## Database (8 tables)

`users`, `games`, `types`, `type_effectiveness`, `pokemon`, `teams`, `team_members`, `comments`
(see `docs/ERD.md`):

- One modern type chart for all games; Pokémon are species only (no regional forms).
- A Pokémon can be used in a game only if `pokemon.generation <= games.generation`.
- The seed contains all 9 generations (1025 Pokemon, 37 games). Duplicate Pokémon in one team are allowed. Slots are 1–6.
- `teams.challenge` is free text (e.g. Nuzlocke). Avatar = sprite of the user's favorite Pokémon (no upload).
- `type_effectiveness` has a composite primary key, so it does not use the generic `getById`.
- Planned (not confirmed): `pokemon.details_json` + `details_fetched_at` as the PokéAPI cache.

## External API rules (PokéAPI)

- Called only from the backend, only for logged-in users, with a **5 second timeout**.
- Success → `info.log`. Failure → `error.log` and a friendly "details temporarily unavailable" fallback.
- The app must keep working (stored stats, teams, analysis) when PokéAPI is down.
- Responses are cached in my database so each Pokémon is fetched at most once per refresh period,
  as PokéAPI's fair-use policy asks.

## Rules the AI must follow

1. Never mix backend and frontend code. No PHP in `frontend/`, no HTML output from `backend/`.
2. Keep the existing code style. Do not introduce new libraries without asking.
3. Explain every change so that the student can defend it without AI help. Work in small steps.
4. Never claim something works without it having been tested; say what was and was not checked.
