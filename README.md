# Game Night

Mobile-first family game scorekeeper. Skyjo Classic is built in; family groups can define custom cumulative-score games.

## Features
- Supabase email/password accounts, private family groups and invitation codes.
- Account-free player roster, shared history and per-player wins.
- Skyjo: 2–8 players, raw round points, positive finisher doubling when not the unique lowest, automatic finish at 100, lowest total wins, tied winners.
- Custom games: high or low total wins; target points, fixed round count, or manual end.
- Saved scorecards, resume, optimistic concurrency checking, undo latest round and manual completion.
- Rules and roster are snapshotted per game to preserve historical meaning.

## Start
Serve the repository root as static files, e.g. `python -m http.server 8000`; open http://localhost:8000. The app loads the pinned Supabase JS client from esm.sh. Production hosting requires HTTPS, allowed auth redirect URLs, and email confirmation settings appropriate to your environment. Cloudflare Pages can host these static files without a build command.

The project connection uses only the public publishable key. No privileged keys are present. The SQL schema in `supabase/schema.sql` installs prefixed tables, RLS and group-join RPC. Apply once to a clean compatible project, then apply `supabase/validate_scorecards.sql`; do not reapply to an existing schema. Existing OurStory legacy tables are not dropped.

## Checks
`node tests/scoring.test.mjs`
`node --check app.js` (with package.json type module).

## Scope
MVP: account signup/signin, groups, players, custom cumulative games, Skyjo scoring, history. No card simulation, per-card entry, guest device-only mode, group removal/ownership transfer, invitation rotation, password reset UI, offline queue, or native mobile app yet. Group members are trusted collaborators who can add games and edit scorecards. Completed games may be reopened by undoing the last round. Totals and penalties are calculated on the client and independently checked by a server-side trigger. The server validates group roster membership, rule snapshots, score ranges, penalties, completion, append/undo transitions and version conflicts. End-to-end auth/browser and multi-device testing required before public deployment.

Skyjo rules reference: https://magilano.com/en/products/skyjo ; https://www.philibertnet.com/fr/product/attachment/5943

## Cloudflare Pages
Build command: `npm run build`; output directory: `dist`; production branch: `main`. The build copies only public frontend assets, not migrations, tests or source control metadata.

### Target score overrides
Target-score game templates store a default. Each new session can override the default and active sessions can update their own target without changing the template. Lowering the target to a reached total completes the session after confirmation. Undo recalculates completion against the current target. Apply `supabase/target_overrides.sql` after the original scorecard validation migration.

### Editing game templates
Family members can edit custom game names, scoring direction, end condition, default target/round count and player limits. Skyjo has a per-family editable default target; official rules remain fixed. Templates are independent of existing session snapshots. Apply `supabase/edit_game_templates.sql` after the target overrides migration. Custom edits use revision checking.

### Manual game closure
Every active scorecard can be ended from the dashboard or scorecard, irrespective of its configured ending condition. After confirmation, recorded scores determine winners; empty games are saved without a winner and do not count toward player wins. Apply `supabase/manual_game_end.sql` after prior migrations.
