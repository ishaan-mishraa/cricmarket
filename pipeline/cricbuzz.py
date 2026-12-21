"""Fetch and parse Cricbuzz pages. No database code lives here, so it can be tested offline."""
import json
import re
import threading
import time
from datetime import datetime

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://www.cricbuzz.com"
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)

# Grey silhouettes Cricbuzz serves for players without a photo.
PLACEHOLDER_IMAGE_IDS = {182026, 1151434}


class ScrapeError(RuntimeError):
    """The page loaded but did not contain what we expected."""


# --- Fetching ---

class Fetcher:
    """HTTP client with retries and a shared minimum gap between requests."""

    def __init__(self, min_interval=0.25, retries=3):
        self.min_interval = min_interval
        self.retries = retries
        self._lock = threading.Lock()
        self._next_slot = 0.0
        self._local = threading.local()

    def _session(self):
        if not hasattr(self._local, "session"):
            self._local.session = requests.Session()
            self._local.session.headers["User-Agent"] = USER_AGENT
        return self._local.session

    def _wait_turn(self):
        with self._lock:
            now = time.monotonic()
            slot = max(now, self._next_slot)
            self._next_slot = slot + self.min_interval
        time.sleep(max(0.0, slot - now))

    def get(self, path):
        url = path if path.startswith("http") else BASE_URL + path
        error = None
        for attempt in range(self.retries):
            self._wait_turn()
            try:
                response = self._session().get(url, timeout=20)
                if response.status_code == 200:
                    response.encoding = "utf-8"
                    return response.text
                error = f"HTTP {response.status_code}"
            except requests.RequestException as exc:
                error = str(exc)
            time.sleep(2 ** attempt)
        raise ScrapeError(f"GET {url} failed: {error}")


# --- Small parsers ---

def parse_price(text):
    """'₹2.4 Cr' -> 24000000, '₹75 L' -> 7500000. Returns None when there is no price."""
    match = re.search(r"([\d.,]+)\s*(CR|L)\b", (text or "").upper())
    if not match:
        return None
    amount = float(match.group(1).replace(",", ""))
    return round(amount * (10_000_000 if match.group(2) == "CR" else 100_000))


def slugify(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def image_url(image_id, name):
    """Square head-and-shoulders photo, or None when Cricbuzz only has the placeholder."""
    if not image_id or int(image_id) in PLACEHOLDER_IMAGE_IDS:
        return None
    return f"https://static.cricbuzz.com/a/img/v1/500x500/i1/c{int(image_id)}/{slugify(name)}.jpg"


def _embedded_text(html):
    """Join the JSON strings Next.js streams into the page."""
    chunks = re.findall(r'self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)', html)
    return "".join(json.loads(chunk) for chunk in chunks)


# --- Auction pages ---

def parse_team_ids(html, year):
    ids = re.findall(rf"/cricket-series/ipl-{year}/auction/teams/(\d+)", html)
    if not ids:
        raise ScrapeError(f"No teams found on the {year} auction page")
    return sorted({int(i) for i in ids})


def parse_auction_team(html, year):
    """Return one team's purse figures and full squad for one season."""
    text = _embedded_text(html)
    start = text.find('"teamInfo":')
    if start == -1:
        raise ScrapeError(f"No teamInfo block on a {year} team page")
    info, _ = json.JSONDecoder().raw_decode(text, start + len('"teamInfo":'))

    details = info["auctionTeamDetails"]
    if details["season"] != f"ipl-{year}":
        raise ScrapeError(f"Expected ipl-{year}, got {details['season']}")

    players = []
    for key, rows in info.items():
        if not key.endswith("List") or not isinstance(rows, list):
            continue
        for row in rows:
            if "playerId" not in row:
                continue
            players.append({
                "cricbuzz_id": str(row["playerId"]),
                "name": row["playerName"].strip(),
                "nationality": row.get("country"),
                "role": row.get("role"),
                "image_url": image_url(row.get("playerImageId"), row["playerName"]),
                "price": parse_price(row.get("auctionPrice")),
                "status": row.get("auctionStatus"),
            })

    return {
        "cricbuzz_id": int(details["teamId"]),
        "name": details["teamFullName"].strip(),
        "year": year,
        "total_purse": parse_price(details.get("totalPurse")),
        "remaining_purse": parse_price(details.get("purseRemaining")),
        "retention_spend": parse_price(details.get("retentionSpent")),
        "auction_spend": parse_price(details.get("auctionSpend")),
        "players": players,
    }


# --- Player profiles ---

BATTING = {
    "innings": ("innings", int), "runs": ("runs", int), "highest_score": ("highest", str),
    "batting_avg": ("average", float), "batting_strike_rate": ("sr", float),
    "fours": ("fours", int), "sixes": ("sixes", int),
    "fifties": ("50s", int), "hundreds": ("100s", int),
}
BOWLING = {
    "wickets": ("wickets", int), "best_bowling": ("bbi", str), "bowling_avg": ("avg", float),
    "economy": ("eco", float), "bowling_strike_rate": ("sr", float),
    "four_wicket_hauls": ("4w", int), "five_wicket_hauls": ("5w", int),
}
# Cricbuzz's "T20" column is T20 internationals, not all T20 cricket.
FORMATS = {"ipl": "IPL", "t20": "T20I"}


def _cast(value, kind):
    value = (value or "").strip()
    if kind is str:
        return value if re.search(r"\d", value) else None
    try:
        return kind(value.replace("*", ""))
    except ValueError:
        return kind(0)


def _parse_stats(soup):
    stats = {}
    for table in soup.find_all("table"):
        heading = table.find_previous("div", string=re.compile("Career Summary", re.I))
        if not heading:
            continue
        fields = BATTING if "Batting" in heading.text else BOWLING
        headers = [th.get_text(strip=True).lower() for th in table.find_all("th")]
        rows = {}
        for tr in table.find_all("tr"):
            cells = [td.get_text(strip=True) for td in tr.find_all("td")]
            if cells:
                rows[cells[0].lower()] = cells
        for column, label in FORMATS.items():
            if column not in headers:
                continue
            index = headers.index(column)

            def cell(row_name):
                cells = rows.get(row_name, [])
                return cells[index] if len(cells) > index else None

            matches = _cast(cell("matches"), int)
            if not matches:
                continue
            entry = stats.setdefault(label, {"matches": matches})
            for name, (row_name, kind) in fields.items():
                entry[name] = _cast(cell(row_name), kind)
    return stats


def parse_profile(html):
    soup = BeautifulSoup(html, "html.parser")
    name_tag = soup.find("span", class_=re.compile("text-xl font-bold"))
    if not name_tag:
        raise ScrapeError("No player name on profile page")

    def meta(label):
        tag = soup.find("div", string=re.compile(f"^{label}$", re.I))
        value = tag.find_next_sibling("div") if tag else None
        return value.get_text(strip=True) if value else None

    dob = None
    match = re.search(r"([A-Za-z]+ \d{1,2}, \d{4})", meta("Born") or "")
    if match:
        dob = datetime.strptime(match.group(1), "%B %d, %Y").strftime("%Y-%m-%d")

    nationality = soup.find("span", class_=re.compile("text-gray-800"))
    name = name_tag.get_text(strip=True)
    photo = soup.find("img", alt=slugify(name)) or soup.find("img", src=re.compile("p=gthumb"))
    photo_id = re.search(r"/c(\d+)/", photo["src"]) if photo else None
    return {
        "name": name,
        "image_url": image_url(photo_id.group(1), name) if photo_id else None,
        "nationality": nationality.get_text(strip=True) if nationality else None,
        "dob": dob,
        "role": meta("Role"),
        "batting_style": meta("Batting Style"),
        "bowling_style": meta("Bowling Style"),
        "stats": _parse_stats(soup),
    }
