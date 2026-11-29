# Game Night — HomeOps HQ module

A standalone React/TypeScript frontend for the Family Hub Game Night tables. Uses the same dependencies and original sage design as HomeOps HQ, plus its saved appearance theme. Sign in with an existing HomeOps account and select a family. New accounts and family management remain in HomeOps HQ.

## Transfer into HomeOps HQ
Copy `src/game-night/` into HomeOps HQ's src tree. Render `<GameNight db={db} family={{id: family.id, name: family.name, timezone: family.timezone}} onManageFamily={...}/>` within its existing shell. Do not copy standalone App.tsx, auth, supabase.ts, copied shell styles, or index.html. Game Night expects HomeOps base styles and theme shell. Shared migration history lives ONLY in HomeOps HQ. Never push the old standalone migrations into Family Hub. Database source: https://github.com/LPredmore/HomeOps-HQ/blob/main/docs/game-night-database.md

## Run
`npm install`, `npm run dev`, `npm run build`, `npm run test:browser`. Public client defaults to Family Hub. The previous deployment is https://dc93e72d.game-night-aih.pages.dev; previous standalone data and its accounts remain unchanged. No automatic import or mapping. Use the existing HomeOps account on the new site.
