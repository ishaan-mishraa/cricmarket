import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))

import cricbuzz
import pipeline
from cricbuzz import ScrapeError, image_url, parse_auction_team, parse_price, parse_profile, slugify

FIXTURES = Path(__file__).parent / "fixtures"


def read(name):
    return (FIXTURES / name).read_text(encoding="utf-8")


def row(cricbuzz_id, name="Player", price=3_000_000, status=None):
    return {"cricbuzz_id": cricbuzz_id, "name": name, "nationality": "India", "role": "Batter",
            "image_url": None, "price": price, "status": status}


def team(cricbuzz_id, players, year=2026):
    return {"cricbuzz_id": cricbuzz_id, "name": f"Team {cricbuzz_id}", "year": year, "players": players}


@pytest.mark.parametrize("text, expected", [
    ("₹2.4 Cr", 24_000_000), ("₹75 L", 7_500_000), ("₹130 Cr", 1_300_000_000),
    ("₹10.75 Cr", 107_500_000), ("--", None), ("", None), (None, None),
])
def test_parse_price(text, expected):
    assert parse_price(text) == expected


def test_slugify_handles_punctuation():
    assert slugify("Lhuan-dre Pretorius") == "lhuan-dre-pretorius"
    assert slugify("Jasprit  Bumrah") == "jasprit-bumrah"


def test_placeholder_photo_is_treated_as_missing():
    for image_id in cricbuzz.PLACEHOLDER_IMAGE_IDS:
        assert image_url(image_id, "Anyone") is None
    assert image_url(845423, "Rashid Khan").endswith("/500x500/i1/c845423/rashid-khan.jpg")


def test_parse_auction_team():
    result = parse_auction_team(read("auction_team.html"), 2027)
    assert result["name"] == "Rajasthan Royals"
    assert result["cricbuzz_id"] == 64
    assert result["total_purse"] == 1_300_000_000
    assert result["remaining_purse"] == 13_500_000
    himateja = next(p for p in result["players"] if p["cricbuzz_id"] == "1431953")
    assert himateja["price"] == 3_000_000
    assert himateja["status"] == "sold"
    assert himateja["image_url"] is None


def test_parse_auction_team_rejects_wrong_season_and_empty_page():
    with pytest.raises(ScrapeError):
        parse_auction_team(read("auction_team.html"), 2026)
    with pytest.raises(ScrapeError):
        parse_auction_team("<html></html>", 2027)


def test_parse_profile_keeps_ipl_and_t20i_apart():
    profile = parse_profile(read("profile.html"))
    assert profile["name"] == "Rashid Khan"
    assert profile["dob"] == "1998-09-20"
    assert profile["role"] == "Bowling Allrounder"
    assert profile["stats"]["IPL"]["matches"] == 153
    assert profile["stats"]["IPL"]["wickets"] == 179
    assert profile["stats"]["IPL"]["best_bowling"] == "4/24"
    assert profile["stats"]["T20I"]["matches"] == 121


def test_spelling_variants_become_one_player():
    seasons = {2025: [team(1, [row("51791", "Vaibhav Suryavanshi")])],
               2026: [team(1, [row("51791", "Vaibhav Sooryavanshi")])]}
    players = pipeline.merge_players(seasons, {})
    assert len(players) == 1
    assert players["51791"]["name"] == "Vaibhav Sooryavanshi"


def test_player_missing_from_the_auction_pages_still_gets_a_profile():
    profile = {"name": "George Linde", "nationality": "South Africa", "image_url": "photo.jpg", "dob": "1991-12-04",
               "role": "Bowling Allrounder", "batting_style": None, "bowling_style": None, "stats": {"T20I": {"matches": 30}}}
    players = pipeline.merge_players({2027: [team(1, [row("1")])]}, {"10187": profile})
    assert set(players) == {"1", "10187"}
    assert players["10187"]["image_url"] == "photo.jpg"
    assert players["10187"]["stats"]["T20I"]["matches"] == 30


def test_country_comes_from_the_auction_registration_not_the_birthplace():
    profile = {"name": "Moises Henriques", "nationality": "Portugal", "image_url": None, "dob": None,
               "role": None, "batting_style": None, "bowling_style": None, "stats": {}}
    listed = {**row("5815", "Moises Henriques"), "nationality": "Australia"}
    players = pipeline.merge_players({2021: [team(1, [listed])]}, {"5815": profile})
    assert players["5815"]["nationality"] == "Australia"


def test_known_duplicate_ids_are_merged():
    seasons = {2025: [team(1, [row("36515", "Digvesh Singh")])]}
    pipeline.apply_aliases(seasons)
    assert seasons[2025][0]["players"][0]["cricbuzz_id"] == "1448289"


def test_price_stays_with_the_team_that_paid_it():
    seasons = {2025: [team(63, [row("7710", "Mitchell Starc")])],
               2026: [team(61, [row("7710", "Mitchell Starc")])]}
    assert {v["year"]: v["team"] for v in pipeline.build_valuations(seasons)} == {2025: 63, 2026: 61}


def test_blank_status_is_read_per_team():
    season = {2026: [
        team(1, [row("1", status="sold"), row("2")]),
        team(2, [row("3", status="retained"), row("4")]),
        team(3, [row("5", status="drafted"), row("6")]),
        team(4, [row("7")]),
    ]}
    types = {v["cricbuzz_id"]: v["acquisition_type"] for v in pipeline.build_valuations(season)}
    assert types == {"1": "Auction", "2": "Retained", "3": "Retained", "4": "Auction",
                     "5": "Drafted", "6": "Auction", "7": "Retained"}


def test_check_stops_a_broken_scrape():
    good = {2026: [team(t, [row(f"{t}-{i}") for i in range(20)]) for t in range(10)]}
    pipeline.check(good, {}, {})
    with pytest.raises(ScrapeError):
        pipeline.check({2026: good[2026][:3]}, {}, {})
    with pytest.raises(ScrapeError):
        pipeline.check(good, {"1": {"stats": {"IPL": {}}}}, {"2": "HTTP 403"})
    no_prices = {2026: [team(t, [row(f"{t}-{i}", price=None) for i in range(20)]) for t in range(10)]}
    with pytest.raises(ScrapeError):
        pipeline.check(no_prices, {}, {})


def test_same_name_gets_its_own_slug():
    assert pipeline.unique_slug("Akash Singh", "2", {"akash-singh": "1"}) == "akash-singh-2"
    assert pipeline.unique_slug("Akash Singh", "1", {"akash-singh": "1"}) == "akash-singh"


def test_extra_photos_only_fill_gaps():
    players = {"36487": {"image_url": None}, "14922": {"image_url": "kept.jpg"}, "0": {"image_url": None}}
    pipeline.add_extra_photos(players)
    assert "wikimedia.org" in players["36487"]["image_url"]
    assert players["14922"]["image_url"] == "kept.jpg"
    assert players["0"]["image_url"] is None
