# AI usage log

> Required by the project rules: one section per milestone with the AI tools used, the most
> important prompts, and **at least two cases where the AI was wrong** – what was wrong,
> how it was noticed, and how it was fixed.

## Milestone 1 – Setup, static frontend, ERD

**Tools used:** Claude (chat, Anthropic) for suggestions during planning topic ideas, advice on best practices during the database design. Additionally used for generating static HTML views after detailed prompts. Claude chat, ChatGPT, Gemini and my locally installed LLM (qwen2.5-coder:7b) were used for explanations and for summarizing HTML, PokeAPI and jQuery docs. On several occasions I asked several different models the same questions just to see how the answers differ. No code-completion tool (Copilot/Cursor) was used. Everything was tested by me in the browser (Chrome Developer Tools). This log and parts of `AGENTS.md` were first drafted by Claude from our chat history and then checked and edited by me.

**Most important prompts**

- "Can you thoroughly analyze the database for weaknesses according to the list of common ones I pasted earlier?" plus my own questions ("what is the point of team_members?", "why do I need pokemon_types and types in your version of the design?") → schema reduced to 8 tables.
- "Explain in detail how a single page app works and what the code looks like, so I can make it myself." → used while initially getting a grasp on how the project should work.
- "Using the Bootswatch Darkly theme, make the static pages for login, register."

**What I decided myself (not the AI)**

- The topic, the guest/trainer/admin split, the main crud entities in my database design and that live PokéAPI details are only for logged-in users (to lower potential over-use of PokéAPI).
- The overall structure for each page, as well as the Darkly theme, and other styling decisions.

**How I used and checked AI output**

- I ran every file in the browser and read the Console / Network tab when something failed.
- The type-weakness numbers on the sample analysis page were fully generated for now, but in future, functional implementation I will carefully design the logic myself with no AI interference according to the logic of pokemon games. AI will at that point be used to check whether my logic is sound, and I will also use other existing calculators I find online to double check several example cases.
- Anything the AI explained (SPA, jQuery vs plain JS, spapp, ERD notation) I had it re-explain until I could say it in my own words. If I could not understand well enough just from the AI explanation, I followed up by diving into reading documentation, watching youtube video explanations and reading posts on the topics at hand.

**Cases where the AI was wrong**

1. The first database design I gave showed AI had 7 tables (only 4 crud entities), which AI helped me improve but provided a new design with 10 tables, including `game_generations` and `pokemon_types`. I asked what the purpose of those tables was and could not understand why I needed them, therefore could not justify them. The generation became a column on `games`, and the types became `type1_id` / `type2_id` on `pokemon`.
2. Since I used the Chat version of Claude from Anthropic most, I had issues keeping it up to date (mostly because I wasn't planning on using it much). Often I would make significant changes to my project and didn't keep it up to date with my project architecture, nor did I provide it with context about the project and the project requirements. Although this could be attributed as my mistake, I believe AI often makes mistakes in this grey zone as it makes many "interesting" suggestions which might lead less experienced developers such as me astray easily. I also sometimes asked my local AI model (qwen2.5-coder:7b) the same questions and it's responses can definitely be considered misleading sometimes. One example of a suggestion which I would consider misguiding or mistaken is:
   - prompt: "I am doing a SPA website project for a course and planning on using FlightPHP, MySQL, and bootstrap as the base for my tech stack. So far I've only done work with Django and python for backend so I want you to explain the differences between Django and FlightPHP and give me a bare-bones plan that could help anyone with their first PHP website."
   - answer: "Since you've already worked with Django, I'd recommend sticking with it for this project. FlightPHP is much more lightweight, meaning you'll have to implement more functionality yourself, including database handling and authentication. Django already provides these features out of the box.
     For a SPA, you can simply use Django as a JSON API backend with Bootstrap and JavaScript on the frontend. Switching to PHP would add a learning curve without providing much benefit for your use case.
     In case you want to stick with PHP
   1. Install PHP, Composer, and MySQL.
   2. Create a FlightPHP project and define your routes.
   3. Connect to MySQL and create your database tables.
   4. Use Bootstrap for styling and JavaScript's fetch() to communicate with your PHP backend.
   5. Implement registration, login, and PHP sessions.
   6. Test each feature before integrating everything into your SPA."

**Things that did not work (process)**

- Asking the AI to give me a complete detailed explanation of all the topics that I will be learning during this project (after I explained the project and tech stack). Either I was not capable of cramming in so much information quickly, or the AI abstractly explained too many concepts in an attempt to summarize it all in one answer message. Now I look up things myself and only ask for detailed explanations of very specific concepts I am covering at the moment.

## Milestone 2 – PHP data-access objects

**Tools used:** Claude chat helped write the DAO classes for comments, games, teams, team members, types, and type effectiveness. I reviewed all of the code Claude wrote and added logic or removed logic I considered unnecessary.

**Most important prompt (summary, not verbatim):** I asked Claude Code to help implement DAO classes for the project's remaining database tables, following the existing `BaseDao` and `PokemonDao` pattern and adding table-specific queries where needed. I do not remember the exact prompt wording.

**What I decided myself (not the AI)**

- Claude suggested changing how the `type_effectiveness` table works because its composite primary key is unusual. I rejected that suggestion because I believe my original table design is sound. The table keeps its composite key, and its DAO uses methods that address an attacker/defender type pair rather than treating the row as if it had a single `id`.
- I reviewed the generated code and decided which logic to add and which unnecessary logic to remove.

**Cases where the AI was wrong or misleading**

- Claude Code's suggestion to change the `type_effectiveness` table design did not fit my intended schema, so I kept the original design. I do not remember enough detail to describe any other specific incorrect Claude output from this milestone.

## Milestone 3 – Services, routes, OpenAPI documentation and external API

**Tools used:** Claude (chat) as a teaching assistant on the course materials, drafting parts of the code and writing temporary test files for quick checks. Claude taught me about concepts while I was learning and coding GameService and PokemonService and their respective route and path files, and it wrote full draft versions of files for the rest of the entities, which I then reviewed and edited. Claude also suggested the Logger class and was used to speed up the process of writing Swagger documentation by generating full drafts that I reviewed.

**Most important prompts (summaries, not verbatim)**

- "Explain BaseService and one service from my teachers code example in full detail, and which steps repeat in every service and why."
- "Check whether what we wrote follows my ERD so far." → found two inconsistencies (generation range in AGENTS.md, TIMESTAMP vs datetime in the ERD).

**What I decided myself (not the AI)**

- I kept `Roles` as admin and trainer only. A guest is simply someone without a token, not a database role.
- I decided that the frontend needs swapping two Pokémon between slots, so a dedicated swap method was added, which swaps the contents of two rows and does not touch the unique slot constraint.
- External API is only called if data isn't found in cache. Pokemon details received through PokeAPI are stored in cache if no data is missing (to align with PokeAPI's policy and regulations and to avoid overuse of their API).
- External API decisions: the cache is a JSON file (`database/pokemon_details.json`), not a database column; the log has to say whether the data was found in the cache before the API was called; if one of the three PokéAPI calls fails, the other details are still returned; the admin import and the login restriction of the endpoint are postponed to milestone4.

**Cases where the AI was wrong or produced poor code**

1. **It invented its own architecture before seeing my teacher's code.** Claude wrote an `ApiException` class and a BaseService with different method names and a validate() that returned data when I only asked it how it would plan this milestone of the project. After I informed it about the professor's project architecture and style, it seemed to become more inline with the project and was more helpful in explaining concepts and programming styles.
2. **It used DAO methods that did not exist.** The first TeamService and TeamMemberService drafts called methods such as `count_newer_than`, `get_by_team_and_slot` and `get_by_team_with_pokemon`, which my DAOs did not have, and used method names like `create` that did not match my BaseDao (`add`). I noticed this when I compared the drafts with my DAO files.

## Milestone 4 – Authentication, authorization, middleware, logging, connected frontend

**Tools used:** GitHub Copilot (Agent mode in VS Code) wrote most of the repetitive code, one phase at a time. Claude (chat) was used as a teaching assistant on the course materials and as a general lookup tool.

**Most important prompts (summaries, not verbatim)**

- Phase prompts to Copilot: "Follow these instructions in detail for this phase: {detailed instructions for what it should implement next}, test with real requests, show pass/fail, clean up test data, say what you could not test, don't claim it works unless you ran it, don't commit."
- The audit prompt (read-only): list every route and compare with the access table, search the frontend for static data and leftover `$.ajax`, test a fresh database import.

**What I decided myself (not the AI)**

- Admins are moderators: full CRUD on users, roles and catalog, but they read and delete user content instead of editing it.
- A team always has 1 to 6 members, enforced in the backend services (one DB transaction on create).
- An admin cannot delete themselves or change their own role, so they can't lock themselves out of the admin panel.
- The admin PokéAPI import previews by Pokédex number and saves only after I click Create. Copilot offered three options and I chose this one.
- Run the project with `php -S localhost:8000 server.php`. Apache in XAMPP did not work and I deferred fixing it to Milestone 5.
- Skipped 2FA, Google SSO and rate limiting for now (not required).

**Cases where the AI was wrong**

1. **Login worked for Copilot but returned 500 for me.** Copilot reported login returned 200 in its tests. In Swagger I got a 500. `Config::JWT_SECRET()` read an environment variable that only existed in Copilot's own terminal. I found it by trying login myself and reading the terminal output. Fix: the secret is now set directly in `config.php`, which is not committed.
2. **"Create team" had no way to choose Pokémon, but was reported as verified.** I found it by registering and creating a team myself. This also made me decide that the "at least 1 Pokémon" rule must be enforced in the backend, not only in the form.
3. **Creating a team as admin failed.** Copilot only tested team creation as a trainer. As admin I got "Field 'user_id' is required.", and the admin saw every team under "Your teams". I found both by using the app as admin. Fix: the owner always comes from the token, and "Your teams" uses the per-user endpoint.

## Milestone 5 – Frontend MVC, validations, deployment

**Tools used:** Claude (as a coding agent in the terminal) wrote most of the code and the deployment files, tested them and explained the steps. It could only commit, push or change my server after asking me for permission and explaining all its actions.

**Most important prompts (summaries, not verbatim)**

- "Read the codebase, the requirements, then make a plan I can follow and learn alongside."
- "Host the website on my domain through a Cloudflare tunnel from my Linux homelab, with Podman or Docker, without opening any ports."
- "What do you mean by 'fewer requests'?" → explanation of the N+1 problem on the Teams page.

**What I decided myself (not the AI)**

- Hosting on my own server through a Cloudflare tunnel, instead of a hosting provider, and the address `pokeplanner.adigolos.dev`.
- The admin login is not in the README or anywhere else in the public repository. I send it to the professor privately.

**Cases where the AI was wrong**

1. **It almost published the admin account.** The planned commit put the new admin's email and password hash into `pokeplanner.sql` and the email into the README, although the repository is public. I said that nobody else may see the account. Fix: the SQL file contains no admin, and `backend/bin/create_admin.php` creates it from the command line.
2. **The first form validation could swallow a click.** Error messages disappeared only when a field lost focus, so the form shrank while the user was clicking "Register" and the click missed the button. The AI's browser test got stuck on it. Fix: invalid fields are checked again as soon as their value changes.
3. **Redirects pointed to `http://` instead of `https://`.** The first Apache rule for this had no effect, which showed in the test on the server, and the second attempt failed too. Fix: `ServerName https://...` inside the `<VirtualHost>` block.
