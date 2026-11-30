# Game Night — HomeOps HQ module

A standalone React/TypeScript frontend for the Family Hub Game Night tables. Uses the same dependencies and original sage design as HomeOps HQ, plus its saved appearance theme. Sign in with an existing HomeOps account and select a family. New accounts and family management remain in HomeOps HQ.

## Transfer into HomeOps HQ
Copy `src/game-night/` into HomeOps HQ's src tree. Render `<GameNight db={db} family={{id: family.id, name: family.name, timezone: family.timezone}} onManageFamily={...}/>` within its existing shell. Do not copy standalone App.tsx, auth, supabase.ts, copied shell styles, or index.html. Game Night expects HomeOps base styles and theme shell. Shared migration history lives ONLY in HomeOps HQ. Never push the old standalone migrations into Family Hub. Database source: https://github.com/LPredmore/HomeOps-HQ/blob/main/docs/game-night-database.md

## Run
`npm install`, `npm run dev`, `npm run build`, `npm run test:browser`. Public client defaults to Family Hub. The previous deployment is https://dc93e72d.game-night-aih.pages.dev; previous standalone data and its accounts remain unchanged. No automatic import or mapping. Use the existing HomeOps account on the new site.

## Additional stock games
Qwirkle, Sequence, Trio, Mille Bornes, Blank Slate and Drawful 2 (Netflix). Sequence and Trio record a winner instead of invented numerical placements; their individual-game standings show win rate. Equal-sized teams are supported for Sequence, Trio and Mille Bornes, with championship points normalized by competing sides. Mille Bornes defaults to modern 1,000-mile race scoring. Drawful 2 records the final displayed scores manually; no Netflix integration. Family Hub migration is maintained in HomeOps HQ.

Custom games support individual-only, optional-team, and team-only play formats. Team-only games require an even eligible player count of at least four. Teams must be equal-sized. The leaderboard uses the format-aware RPC, with all/individual/team filters; mixed/team and winner-only standings rank by normalized placement, while raw-score averages remain visible. Purely individual numeric games rank by raw averages. 

Guests can be added by name directly while setting up a game, or from the Players tab. They are saved only in the selected family roster and can be reused. Their actual results remain in history and affect opponent placement; neither leaderboard includes guests. Both leaderboard APIs enforce current family membership and selected family ID in the database.
