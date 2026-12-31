# PokéPlanner

A Pokémon team builder and weakness analyzer. Build a team of 1–6 Pokémon for a specific game (like Pokémon Emerald Version) and instantly see what it is weak to and where it has gaps. Trainers can share teams publicly and comment on each other's teams, and anyone can browse the Pokédex without an account.

**Author:** Adi Golos

**Course:** Web Programming

**Live application:** https://pokeplanner.adigolos.dev

**API documentation (Swagger):** https://pokeplanner.adigolos.dev/backend/public/v1/docs/

---

## Project description

In the main Pokémon games, a player builds a team of 6. Every Pokémon has one or two types (Fire, Water, Grass...), and every type is strong or weak against others, which is hard for beginners to keep track of. Many players rely on spreadsheets or outdated apps, especially for community challenge runs such as Nuzlockes.

PokéPlanner solves this by:

- letting trainers build teams for a chosen game and note the challenge they are playing (for example a Nuzlocke),
- calculating the team's weaknesses, resistances and immunities automatically and showing them as a chart and warnings,
- letting trainers share teams publicly and comment on them,
- offering a public Pokédex, with extra details (height, weight, abilities, evolutions, artwork) fetched live from PokéAPI for logged-in users.

It is a single-page application with a pure PHP REST backend, and it is designed to work on phones as well as desktops.

## Features

- Public Pokédex with search, type and generation filters, and a base-stat bar chart; team analysis uses a bar chart for weakness, resistance and immunity counts
- "Show more details" on every Pokémon (logged-in trainers and admins): live data from PokéAPI
- Public teams and comments, readable without an account
- Registration and login with JWT authentication
- Team builder with 1–6 slots (duplicates allowed, like in the games), game selection, an optional challenge field and live weakness analysis
- Profile with a bio, a favorite Pokémon (its sprite is the avatar), the game currently being played, username/password changes and account deletion
- Admin panel for users and roles, the Pokémon catalog (with PokéAPI import), games, types, the type chart and team/comment moderation

## Roles and access

Guest means an unauthenticated visitor; it is not a database role. The database roles are `trainer` and `admin`. Guests can browse the Pokédex and read public teams, their analysis and comments.

| Action | Guest | Trainer | Admin |
| --- | --- | --- | --- |
| Read public teams, members, comments and analysis | yes | yes | yes |
| Read private teams, members, comments and analysis | no | own teams only | yes |
| Create a team or comment | no | as self; comments on public teams | as self; comments on public teams |
| Add, edit, remove or swap team members | no | own teams only | own teams only; members cannot be transferred |
| Edit a team | no | own teams only | own teams only |
| Delete a whole team | no | own teams only | any team |
| Edit a comment | no | own comments only | own comments only |
| Delete a comment | no | own comments only | any comment |
| Global team/member/comment lists and all-user team/comment lists | no | no | yes |
| Create a user account | no | no | yes |
| Read or update user records | no | own account | any account |
| Change a password | no | own account | own account only |
| Delete an account | no | own account | other accounts only; cannot delete self |
| Manage user roles | no | no | other users' roles; cannot change own role |
| Manage catalog data (Pokémon, games, types and type chart) | no | no | yes |

Trainers can edit their own profile and change their own username or password. Password changes require the current password. Admins can create, read, update and delete other user accounts, change other users' roles, and manage catalog data. They can read every team, member and comment, including private teams, and manage their own teams, members and comments. Admins are moderators, not impersonators: they cannot edit another user's team, members or comment, delete their own account or change their own role. Password changes remain self-only.

The API requires every team to contain 1–6 Pokémon. Team creation validates this in a transaction, and removing the final member is rejected.

### Test accounts

| Role    | Email | Password |
| ------- | ----- | -------- |
| Admin   | sent privately to the professor | sent privately to the professor |
| Trainer | trainer@pokeplanner.test | Trainer123! |

## Entities and relationships

**Core CRUD entities (5):** `users`, `pokemon`, `teams`, `games`, `comments`.
**Supporting tables (3):** `types`, `type_effectiveness`, `team_members`.

| Table              | Purpose                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| users              | Accounts, with a role (`trainer` or `admin`) and optional profile info (bio, favorite Pokémon, current game) |
| pokemon            | Catalog entries: dex number, name, generation, one or two types, sprite and six base stats                   |
| types              | The 18 Pokémon types                                                                                         |
| type_effectiveness | The type chart: attacker type, defender type and multiplier (0, 0.5, 1 or 2)                                 |
| games              | The games a team can be built for (name, generation, release year), managed by admins                        |
| teams              | A user's named team for a game, with an optional challenge (e.g. Nuzlocke), public or private; the API requires 1–6 members |
| team_members       | Which Pokémon sit in which slot (1-6) of a team (many-to-many), plus nicknames                               |
| comments           | Comments by users on public teams                                                                            |

Key relationships:

- A user has many teams and many comments, and can pick one favorite Pokémon and one currently played game.
- A team belongs to one user and one game, and has 1–6 members (one per slot).
- A Pokémon has one or two types and can be in many teams, even twice in the same team.
- A game is used by many teams. A Pokémon is allowed in a game if its generation is not newer than the game's.

ERD: [docs/erd.md](docs/erd.md) and [docs/erd.png](docs/erd.png)

## External API

**[PokéAPI](https://pokeapi.co)** - free and without an API key

Everything the application's own logic needs (name, types, base stats, generation, sprite) is stored in the project's database, so the Pokédex, teams and weakness analysis never depend on the API. Extra information is fetched live through the backend when a logged-in trainer or admin clicks **Show more details** on a Pokémon: height, weight, abilities, Pokédex description, evolution chain and official artwork. Guests see a "log in to see more details" prompt instead. Admins can import a Pokémon by its Pokédex number to prefill the catalog form.

Calls use a 5 second timeout. Successes are written to the info log and failures to the error log. Complete results are cached in the `database/pokemon_details.json` file for reuse. If PokéAPI is unavailable, the details panel shows a "details temporarily unavailable" message, and the stored data and the rest of the application keep working.

## Tech stack

- **Backend:** PHP, FlightPHP, PDO, MySQL, JWT, OpenAPI (Swagger)
- **Frontend:** HTML, CSS, JavaScript, Bootstrap 5 (Bootswatch theme), jQuery Validation, Highcharts, DataTables
- **Architecture:** single-page application, REST API, routes -> services -> DAOs, with middleware for authentication, authorization, request logging and error handling

## Running locally

1. Import `database/pokeplanner.sql` into MySQL. **Warning:** this script drops and recreates the `pokeplanner` database. Back up any existing database with that name before importing.
2. Copy `backend/config/config.example.php` to `backend/config/config.php` and set the database credentials and JWT secret.
3. If dependencies are not installed yet, run `cd backend && composer install`, then return to the project root.
4. The SQL file contains no admin account. To create one locally, run `php backend/bin/create_admin.php` and choose its login details.
5. From the project root, start the PHP built-in server:

   ```sh
   php -S localhost:8000 server.php
   ```

6. Open the app at [http://localhost:8000/frontend/](http://localhost:8000/frontend/). The API is at `/backend/`, and Swagger UI is at [http://localhost:8000/backend/public/v1/docs/](http://localhost:8000/backend/public/v1/docs/).

The SPA derives its API base from the `/frontend/` page URL, so frontend requests use the same origin and do not require CORS configuration.

## Deployment

The live site runs on the author's own Linux server (Rocky Linux) in three rootless Podman containers on a private network:

```
browser -- HTTPS --> Cloudflare <-- tunnel -- cloudflared --> Apache + PHP (app) --> MySQL 8.4
```

`cloudflared` connects out to Cloudflare, so no port is open on the server or the router. Cloudflare provides HTTPS.

- `Dockerfile` and `deploy/apache.conf` define the app image. It contains no secrets.
- `deploy/quadlet/` describes the containers as systemd services, which start again after a reboot.
- `deploy/deploy.sh` sends the last commit to the server, builds the image there and restarts the app.
- `deploy/server/` contains the server setup, the nightly database backup and the restore script.

The database passwords and the JWT secret are generated on the server and stored as Podman secrets.

## Project structure

```
server.php          PHP built-in server router for /frontend/ and /backend/
Dockerfile          production image of the app
deploy/             Apache config, container services, deploy and backup scripts
backend/
  bin/               create_admin.php
  .htaccess
  config/            config.example.php (config.php is not committed)
  rest/
    dao/
    routes/
    services/
  middleware/        auth, optional auth, role checks, security headers, request logging, errors
  public/v1/docs/    OpenAPI/Swagger UI
  utils/
  logs/              info.log and error.log (not committed)
  vendor/            Composer dependencies (not committed)
  index.php
  composer.json
  composer.lock
  phinx.php
frontend/
  css/               spapp.css, style.css
  js/
    app.js           routing, navbar and view guards
    components/      shared UI components
    lib/             spapp router
    pages/           *-page.js initializers for connected views
    services/        rest-client.js and *-service.js API clients
  views/             HTML templates
  assets/img/
  index.html
database/
  pokeapi_csv/       csv files used for seeding database
  import_data.py     python script for seeding data
  pokeplanner.sql
  pokemon_details.json  PokéAPI response cache
docs/
  erd.md
  erd.png
  AI_LOG.md
AGENTS.md
README.md
.gitignore
```

## AI usage

AI tools are used as documented in `AGENTS.md` (context rules for AI assistants) and `docs/AI_LOG.md` (tools used, key prompts, and cases where the AI was wrong).

## Credits

- Pokémon data and sprites from [PokéAPI](https://pokeapi.co). Pokémon and related names are trademarks of their respective owners, and this is a non-commercial student project.
- Bootswatch theme: [Darkly](https://bootswatch.com/darkly/)
- Charts: Highcharts. Tables: DataTables.
