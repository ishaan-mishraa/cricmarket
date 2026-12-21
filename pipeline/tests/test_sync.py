"""Run sync() against a small in-memory stand-in for the Supabase client."""
import sys
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).parents[1]))

import pipeline


class FakeTable:
    def __init__(self, rows):
        self.rows, self.window = rows, None

    def select(self, *_):
        return self

    order = select

    def range(self, start, end):
        self.window = (start, end + 1)
        return self

    def upsert(self, rows, on_conflict):
        assert len({frozenset(row) for row in rows}) == 1, "PostgREST needs the same keys in every row"
        keys = on_conflict.split(",")
        for row in rows:
            match = next((r for r in self.rows if all(r[k] == row[k] for k in keys)), None)
            if match:
                match.update(row)
            else:
                self.rows.append({"id": f"id-{len(self.rows)}", **row})
        return self

    def execute(self):
        rows = self.rows[slice(*self.window)] if self.window else self.rows
        return SimpleNamespace(data=[dict(row) for row in rows])


class FakeDb:
    def __init__(self, **tables):
        self.tables = tables

    def table(self, name):
        return FakeTable(self.tables.setdefault(name, []))


def player(cricbuzz_id, name, **extra):
    return {"cricbuzz_id": cricbuzz_id, "name": name, "image_url": None, "stats": {"IPL": {"matches": 5}}, **extra}


def test_sync_keeps_a_registered_country_when_only_the_profile_was_loaded():
    db = FakeDb(teams=[], players=[{"id": "p1", "cricbuzz_id": "5815", "slug": "moises-henriques",
                                    "name": "Moises Henriques", "nationality": "Australia"}])
    players = {"5815": player("5815", "Moises Henriques", profile_country="Portugal"),
               "7": player("7", "New Player", profile_country="Nepal")}
    pipeline.sync(db, {}, players, [])
    assert [row["nationality"] for row in db.tables["players"]] == ["Australia", "Nepal"]


def test_sync_updates_existing_players_without_duplicating_or_renaming_links():
    db = FakeDb(
        teams=[{"id": "team-lsg", "cricbuzz_id": 966, "name": "Lucknow Super Giants", "league": "IPL"}],
        players=[{"id": "p1", "cricbuzz_id": "14696", "slug": "akash-maharaj-singh", "name": "Akash Maharaj Singh",
                  "dob": "2002-04-26", "image_url": "placeholder.jpg"}],
    )
    season = [{"cricbuzz_id": 966, "name": "Lucknow Super Giants", "total_purse": 1, "remaining_purse": 0,
               "retention_spend": 1, "auction_spend": 0, "players": []}]
    players = {"14696": player("14696", "Akash Singh"), "9": player("9", "Akash Maharaj Singh")}
    valuations = [{"cricbuzz_id": i, "year": 2027, "team": 966, "price": 3_000_000, "acquisition_type": "Retained"}
                  for i in players]

    for _ in range(2):  # running twice must not add rows
        pipeline.sync(db, {2027: season}, players, valuations)

    stored = {row["cricbuzz_id"]: row for row in db.tables["players"]}
    assert len(db.tables["players"]) == 2
    assert stored["14696"]["id"] == "p1"
    assert stored["14696"]["slug"] == "akash-maharaj-singh"
    assert stored["14696"]["name"] == "Akash Singh"
    assert stored["14696"]["dob"] == "2002-04-26"
    assert stored["14696"]["image_url"] is None
    assert stored["9"]["slug"] == "akash-maharaj-singh-9"
    assert len(db.tables["teams"]) == 1
    assert len(db.tables["valuations"]) == 2
    assert db.tables["valuations"][0]["team_id"] == "team-lsg"
    assert len(db.tables["player_stats"]) == 2
