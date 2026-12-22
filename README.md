<h1 align="center">🏏 CricMarket</h1>

<p align="center">
  <b>IPL auction prices, team purses and player stats in one place</b><br>
  <a href="https://cricmarket.ishaanm.dev">cricmarket.ishaanm.dev</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/Hono-E36002?style=flat-square&logo=hono&logoColor=white" alt="Hono" />
  <img src="https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers" />
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white" alt="GitHub Actions" />
</p>

---

CricMarket tracks the money side of the IPL: what every franchise paid for each player since 2021, how much of each purse is left, and each player's IPL and T20 international numbers alongside their price.

> **Scope today:** IPL only. Prices shown are actual auction or retention prices, not estimated market values.

## Features

- **Market map:** every player in the current squads as a tile, sized by price, grouped by team and coloured by how the price changed since the season before.
- **Search anywhere:** press Ctrl K or / to find any player since 2021.
- **Player directory:** search every player since 2021 by name, and filter by season, role, team and country. Search allows for different spellings of the same name.
- **Player profiles:** photo, country, role, IPL and T20 international stats, and the price and team for each season.
- **Team pages:** published purse, amount left and the full squad by role, for every team and season from 2021 to 2027.
- **Currency switch:** view prices in INR, USD, GBP or AUD.
- **Draft Room:** sign in and build a 15-player squad within the current IPL purse.
- **AI notes:** Gemini-written notes on a player's stats or your squad, for signed-in users with a daily limit.

## How it works

```mermaid
flowchart LR
    A[GitHub Actions<br/>daily cron] --> B[Python scraper<br/>Requests + BeautifulSoup]
    B --> C[(Supabase<br/>PostgreSQL)]
    C --> D[Hono API<br/>Cloudflare Workers]
    C --> E[Next.js app<br/>Vercel]
    D --> E
```

| Layer | Folder | What it does |
| --- | --- | --- |
| **Data pipeline** | `pipeline/` | Collects squads, auction prices, purses, profiles and stats. Players are matched on their Cricbuzz ID, and nothing is saved if a scrape looks incomplete |
| **Automation** | `.github/workflows/` | Refreshes the latest season every day at 02:00 UTC, and runs lint, type checks and tests on every pull request |
| **API** | `server/` | Read-only Hono endpoints on Cloudflare Workers: `/api/seasons`, `/api/teams`, `/api/teams/:id`, `/api/players`, `/api/players/:slug` |
| **Frontend** | `client/` | Next.js App Router with Tailwind CSS; Supabase Auth for sign-in and the Draft Room |
| **Database** | Supabase | `players`, `teams`, `team_seasons`, `valuations`, `player_stats`, plus `manager_profiles` and `user_squads` for the Draft Room. Draft rules are enforced in the database (`supabase/migrations/`) |

Player data and prices come from publicly available Cricbuzz pages. A few photos come from Wikimedia Commons and are credited on the player's page. Flags are from [flag-icons](https://github.com/lipis/flag-icons) (MIT).

## Run it locally

**Prerequisites:** Node.js, pnpm, Python 3.11+ and a Supabase project with the tables above (read access via RLS).

**1. Seed the database**
```bash
cd pipeline
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python pipeline.py --from-season 2021        # every season
python pipeline.py --dry-run out.json        # scrape without a database
```
Create `pipeline/.env` with `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`. Never commit it.

**2. Start the API**
```bash
cd server
pnpm install
pnpm dev                 # http://127.0.0.1:8787
```
Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `server/wrangler.jsonc`.

**3. Start the frontend**
```bash
cd client
npm install
npm run dev              # http://localhost:3000
```
Create `client/.env.local` with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL` (the API above) and `GEMINI_API_KEY` (only needed for the AI notes).

## Roadmap

- [ ] Estimated player values from performance data, compared with what teams actually paid
- [ ] Phase-wise stats (powerplay, middle, death) from Cricsheet ball-by-ball data
- [ ] Seasons before 2021 and more leagues

---

<p align="center">
  Built by <a href="https://github.com/ishaan-mishraa">Ishaan Mishra</a>
</p>
