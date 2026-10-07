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

CricMarket tracks the money side of the IPL: what every franchise paid for each player in the 2024, 2025 and 2026 auctions, how much of each team's purse is spent, and each player's T20 numbers alongside their price.

> **Scope today:** IPL only. Prices shown are actual auction or retention prices, not estimated market values.

## Features

- **Player directory:** search and filter every player in the IPL 2026 squads by name, team and role.
- **Player profiles:** photo, role, nationality, T20 career stats and an auction-price history chart across seasons.
- **Team purses:** spend and remaining budget for all 10 franchises against the ₹125 crore purse, plus league-wide totals.
- **Currency switch:** view prices in INR, USD, GBP or AUD.
- **Draft Room:** sign in, build your own squad within a budget, and track what you've spent.
- **AI assistant (experimental):** Gemini-generated notes on a player's stats and on your drafted squad's balance and budget.

## How it works

```mermaid
flowchart LR
    A[GitHub Actions<br/>daily cron] --> B[Python scraper<br/>Playwright + BeautifulSoup]
    B --> C[(Supabase<br/>PostgreSQL)]
    C --> D[Hono API<br/>Cloudflare Workers]
    C --> E[Next.js app<br/>Vercel]
    D --> E
```

| Layer | Folder | What it does |
| --- | --- | --- |
| **Data pipeline** | `pipeline/` | `pipeline.py` collects IPL 2026 squads, player profiles and T20 stats. `financials.py` collects 2024–2026 auction prices and acquisition types (auction, retained, etc.) |
| **Automation** | `.github/workflows/` | Runs `pipeline.py` every day at 02:00 UTC. `financials.py` is run manually after each auction |
| **API** | `server/` | Read-only Hono endpoints on Cloudflare Workers: `/api/teams`, `/api/teams/:id`, `/api/players`, `/api/players/:slug` |
| **Frontend** | `client/` | Next.js App Router with Tailwind CSS and Recharts; Supabase Auth for sign-in and the Draft Room |
| **Database** | Supabase | `players`, `teams`, `valuations`, `player_stats`, plus `manager_profiles` and `user_squads` for the Draft Room |

Player data and prices come from publicly available Cricbuzz pages.

## Run it locally

**Prerequisites:** Node.js, pnpm, Python 3.11+ and a Supabase project with the tables above (read access via RLS).

**1. Seed the database**
```bash
cd pipeline
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium
python pipeline.py       # squads, profiles, stats
python financials.py     # auction prices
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
Create `client/.env.local` with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL` (the API above) and `GEMINI_API_KEY` (only needed for the AI assistant).

## Roadmap

- [ ] Estimated player values from performance data, compared with what teams actually paid
- [ ] Phase-wise stats (powerplay, middle, death) from Cricsheet ball-by-ball data
- [ ] Earlier auction seasons and more leagues

---

<p align="center">
  Built by <a href="https://github.com/ishaan-mishraa">Ishaan Mishra</a>
</p>
