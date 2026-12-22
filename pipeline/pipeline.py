"""Collect IPL squads, auction prices, purses and player stats, then sync them to Supabase.

    python pipeline.py                          # latest season (what the daily job runs)
    python pipeline.py --from-season 2021       # backfill every season since 2021
    python pipeline.py --dry-run out.json       # scrape and check only, no database needed

Players are matched on their Cricbuzz ID, never on their name, so different spellings
(Sooryavanshi / Suryavanshi) always land on the same person.
"""
import argparse
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from pathlib import Path

from cricbuzz import Fetcher, ScrapeError, parse_auction_team, parse_profile, parse_team_ids, slugify

FIRST_SEASON = 2021
MIN_SQUAD = 15           # fewer players than this means the auction hasn't happened yet
MAX_PROFILE_FAILURES = 0.05
WORKERS = 6

# Cricbuzz sometimes lists one person under two IDs. Map the wrong ID to the right one.
ID_ALIASES = {
    "36515": "1448289",  # Digvesh Singh -> Digvesh Singh Rathi (LSG 2025)
    "14327": "14696",    # Akash Singh, the LSG left-arm seamer (LSG 2025)
}


# --- Scraping ---

def scrape_season(fetcher, year):
    team_ids = parse_team_ids(fetcher.get(f"/cricket-series/ipl-{year}/auction/teams"), year)
    with ThreadPoolExecutor(WORKERS) as pool:
        return list(pool.map(
            lambda team_id: parse_auction_team(
                fetcher.get(f"/cricket-series/ipl-{year}/auction/teams/{team_id}"), year),
            team_ids,
        ))


def season_is_complete(teams):
    return len(teams) >= 8 and all(len(team["players"]) >= MIN_SQUAD for team in teams)


def scrape_latest_season(fetcher):
    """Next year's auction is held in December, so try next year before this year."""
    this_year = date.today().year
    for year in (this_year + 1, this_year):
        try:
            teams = scrape_season(fetcher, year)
        except ScrapeError as exc:
            print(f"IPL {year}: not available ({exc})")
            continue
        if season_is_complete(teams):
            return year, teams
        print(f"IPL {year}: squads are not complete yet")
    raise ScrapeError("No complete season found")


def scrape_profiles(fetcher, ids):
    profiles, failures = {}, {}

    def load(cricbuzz_id):
        try:
            profiles[cricbuzz_id] = parse_profile(fetcher.get(f"/profiles/{cricbuzz_id}/player"))
        except (ScrapeError, ValueError, KeyError) as exc:
            failures[cricbuzz_id] = str(exc)

    with ThreadPoolExecutor(WORKERS) as pool:
        list(pool.map(load, ids))
    return profiles, failures


# --- Combining ---

def apply_aliases(seasons):
    for teams in seasons.values():
        for team in teams:
            for row in team["players"]:
                row["cricbuzz_id"] = ID_ALIASES.get(row["cricbuzz_id"], row["cricbuzz_id"])


def merge_players(seasons, profiles):
    """One record per Cricbuzz ID. The profile wins, except for the country, then the newest season."""
    players = {i: {"cricbuzz_id": i, "image_url": None} for i in profiles}
    for year in sorted(seasons, reverse=True):
        for team in seasons[year]:
            for row in team["players"]:
                player = players.setdefault(row["cricbuzz_id"], {"cricbuzz_id": row["cricbuzz_id"]})
                for field in ("name", "nationality", "image_url"):
                    player[field] = player.get(field) or row[field]
                player["auction_role"] = player.get("auction_role") or row["role"]
    for cricbuzz_id, player in players.items():
        profile = profiles.get(cricbuzz_id)
        if profile:
            for field in ("name", "image_url", "dob", "role", "batting_style", "bowling_style"):
                player[field] = profile[field] or player.get(field)
            # Profiles sometimes give a birthplace. The auction page has the country a player is registered under.
            player["profile_country"] = profile["nationality"]
            player["stats"] = profile["stats"]
    return players


def add_extra_photos(players):
    """Fill gaps from photos.json: free-licence photos checked by hand, keyed by Cricbuzz ID."""
    extra = json.loads((Path(__file__).parent / "photos.json").read_text(encoding="utf-8"))
    for cricbuzz_id, player in players.items():
        if not player["image_url"] and cricbuzz_id in extra:
            player["image_url"] = extra[cricbuzz_id]["url"]


ACQUISITION_NAMES = {"sold": "Auction", "rtm": "Right to Match"}


def blank_status_meaning(team):
    """Cricbuzz leaves one group in each squad unmarked. If auction buys are marked 'sold',
    the unmarked players were retained. If retained or drafted players are marked, the
    unmarked players were auction buys. This differs between teams in the same season."""
    statuses = {row["status"] for row in team["players"]}
    if "sold" not in statuses and statuses & {"retained", "drafted"}:
        return "Auction"
    return "Retained"


def build_valuations(seasons):
    """One price per player per season. If a player is listed twice, the row with a price wins."""
    valuations = {}
    for year, teams in seasons.items():
        for team in teams:
            blank = blank_status_meaning(team)
            for row in team["players"]:
                status = (row["status"] or "").strip().lower()
                key = (row["cricbuzz_id"], year)
                current = valuations.get(key)
                if current and (current["price"] or 0) >= (row["price"] or 0):
                    continue
                valuations[key] = {
                    "cricbuzz_id": row["cricbuzz_id"], "year": year,
                    "team": team["cricbuzz_id"], "price": row["price"],
                    "acquisition_type": ACQUISITION_NAMES.get(status, status.title()) or blank,
                }
    return list(valuations.values())


def check(seasons, profiles, failures):
    """Stop before writing anything if the scrape looks wrong."""
    problems = [f"IPL {year}: incomplete squads" for year, teams in seasons.items()
                if not season_is_complete(teams)]
    for year, teams in seasons.items():
        rows = [row for team in teams for row in team["players"]]
        unpriced = sum(row["price"] is None for row in rows)
        if rows and unpriced > len(rows) * 0.1:
            problems.append(f"IPL {year}: {unpriced} of {len(rows)} players have no price")
    attempted = len(profiles) + len(failures)
    if attempted and len(failures) > attempted * MAX_PROFILE_FAILURES:
        problems.append(f"{len(failures)} of {attempted} profiles failed: {list(failures.items())[:3]}")
    if profiles and not any(profile["stats"] for profile in profiles.values()):
        problems.append("No stats found on any profile")
    if problems:
        raise ScrapeError("; ".join(problems))


# --- Database ---

def fetch_all(query):
    """Read every row. Supabase returns at most 1000 per request."""
    rows = []
    while True:
        page = query().range(len(rows), len(rows) + 999).execute().data
        rows += page
        if len(page) < 1000:
            return rows


def stored_player_ids(db):
    return {row["cricbuzz_id"] for row in fetch_all(
        lambda: db.table("players").select("id, cricbuzz_id").order("id"))}


def upsert(db, table, rows, on_conflict):
    for start in range(0, len(rows), 200):
        db.table(table).upsert(rows[start:start + 200], on_conflict=on_conflict).execute()


def unique_slug(name, cricbuzz_id, taken):
    slug = slugify(name)
    return slug if taken.get(slug, cricbuzz_id) == cricbuzz_id else f"{slug}-{cricbuzz_id}"


def sync(db, seasons, players, valuations):
    # Teams are matched on Cricbuzz ID too: RCB was "Bangalore" until 2024.
    team_names = {}
    for year in sorted(seasons):
        for team in seasons[year]:
            team_names[team["cricbuzz_id"]] = team["name"]
    upsert(db, "teams", [{"cricbuzz_id": i, "name": name, "league": "IPL"}
                         for i, name in team_names.items()], "cricbuzz_id")
    team_ids = {t["cricbuzz_id"]: t["id"] for t in db.table("teams").select("id, cricbuzz_id").execute().data}

    upsert(db, "team_seasons", [{
        "team_id": team_ids[team["cricbuzz_id"]], "year": year,
        "total_purse": team["total_purse"], "remaining_purse": team["remaining_purse"],
        "retention_spend": team["retention_spend"], "auction_spend": team["auction_spend"],
    } for year, teams in seasons.items() for team in teams], "team_id,year")

    # Existing players keep their slug so links don't break.
    existing = {p["cricbuzz_id"]: p for p in fetch_all(
        lambda: db.table("players").select("*").order("id"))}
    taken = {p["slug"]: cricbuzz_id for cricbuzz_id, p in existing.items()}
    rows = []
    for cricbuzz_id, player in players.items():
        old = existing.get(cricbuzz_id, {})
        slug = old.get("slug") or unique_slug(player["name"], cricbuzz_id, taken)
        taken[slug] = cricbuzz_id
        row = {"cricbuzz_id": cricbuzz_id, "slug": slug}
        for field in ("name", "dob", "role", "batting_style", "bowling_style"):
            row[field] = player.get(field) or old.get(field)
        row["nationality"] = player.get("nationality") or old.get("nationality") or player.get("profile_country")
        row["image_url"] = player["image_url"]
        rows.append(row)
    upsert(db, "players", rows, "cricbuzz_id")
    player_ids = {p["cricbuzz_id"]: p["id"] for p in fetch_all(
        lambda: db.table("players").select("id, cricbuzz_id").order("id"))}

    upsert(db, "valuations", [{
        "player_id": player_ids[v["cricbuzz_id"]], "team_id": team_ids[v["team"]],
        "league": "IPL", "year": v["year"], "actual_price_local": v["price"],
        "original_currency": "INR", "acquisition_type": v["acquisition_type"],
    } for v in valuations], "player_id,year")

    now = datetime.now(timezone.utc).isoformat()
    upsert(db, "player_stats", [
        {"player_id": player_ids[cricbuzz_id], "format_or_league": label, "last_updated": now, **values}
        for cricbuzz_id, player in players.items() for label, values in player.get("stats", {}).items()
    ], "player_id,format_or_league")
    print(f"Synced {len(rows)} players and {len(valuations)} prices")


# --- Entry point ---

def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--from-season", type=int, help=f"backfill from this season (earliest {FIRST_SEASON})")
    parser.add_argument("--dry-run", metavar="FILE", help="write the scraped data to FILE instead of the database")
    args = parser.parse_args()

    db = None
    if not args.dry_run:
        from dotenv import load_dotenv
        from supabase import create_client
        load_dotenv()
        db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_KEY"])

    fetcher = Fetcher()
    latest, teams = scrape_latest_season(fetcher)
    seasons = {latest: teams}
    for year in range(max(args.from_season or latest, FIRST_SEASON), latest):
        seasons[year] = scrape_season(fetcher, year)
    for year in sorted(seasons):
        print(f"IPL {year}: {len(seasons[year])} teams, {sum(len(t['players']) for t in seasons[year])} players")

    apply_aliases(seasons)
    ids = {row["cricbuzz_id"] for teams in seasons.values() for team in teams for row in team["players"]}
    if db and args.from_season:
        # Mid-season replacements can be missing from the auction pages, so refresh stored players too.
        ids |= stored_player_ids(db)
    profiles, failures = scrape_profiles(fetcher, sorted(ids))
    print(f"Profiles: {len(profiles)} loaded, {len(failures)} failed")
    for cricbuzz_id, reason in failures.items():
        print(f"  {cricbuzz_id}: {reason}")

    check(seasons, profiles, failures)
    players = merge_players(seasons, profiles)
    add_extra_photos(players)
    valuations = build_valuations(seasons)

    if args.dry_run:
        with open(args.dry_run, "w", encoding="utf-8") as file:
            json.dump({"seasons": seasons, "players": players, "valuations": valuations}, file, ensure_ascii=False)
        print(f"Dry run: wrote {args.dry_run}")
    else:
        sync(db, seasons, players, valuations)


if __name__ == "__main__":
    try:
        main()
    except ScrapeError as exc:
        sys.exit(f"Scrape failed, nothing was saved: {exc}")
