"""Weekly announcements from announcements.yaml. They show in a box under a week's header, newest first,
and a week with none has no box. The site also writes them to announcements.json for the emailer.

Builds a copy of the site with two announcements in week 1, one dated before week 1, one in week 3 with no time
and email: false, and one with no text, which the site leaves out. Then checks how weeks 1 to 3 render, and the feed.
"""

import json
import re

import pytest
import yaml
from playwright.sync_api import expect

from conftest import NOW, ROOT, build_copy, copy_site

ANNOUNCEMENTS = [
    {"date": "2027-01-05", "time": "9:00 AM", "text": "The first one, with **bold** text and [the lab](student-lab/)."},
    {"date": "2027-01-07", "time": "2:30 PM", "text": "The second one, with [a link](https://example.test/a)."},
    {"date": "2027-01-19", "time": "", "text": "A week 3 one with no time.", "email": False},
    {"date": "2027-01-20", "time": "8:00 AM", "text": ""},
    {"date": "2026-12-20", "time": "1:00 PM", "text": "A welcome sent before the quarter."},
]


@pytest.fixture(scope="module")
def built(tmp_path_factory):
    """A copy of the site with ANNOUNCEMENTS, built. Returns (home page HTML, announcements.json as data)."""
    tmp = tmp_path_factory.mktemp("announcements")
    src = copy_site(tmp / "src")
    folder = src / "data" / yaml.safe_load((src / "hugo.yaml").read_text())["params"]["term"]
    (folder / "announcements.yaml").write_text(yaml.safe_dump(ANNOUNCEMENTS, allow_unicode=True, sort_keys=False))
    html = build_copy(src, tmp / "out", NOW)
    return html, json.loads((tmp / "out" / "announcements.json").read_text())


@pytest.fixture(scope="module")
def weeks(built, browser):
    """Weeks 1 to 3 of the built copy, each loaded on its own in a browser page. Returns {week: page}."""
    html, _ = built
    pages = {}
    for week in (1, 2, 3):
        section = re.search(rf'<section id="week-{week}".*?</section>', html, re.DOTALL).group(0)
        page = browser.new_page()
        page.set_content(section)   # no stylesheets: the markup is what is checked
        pages[week] = page
    yield pages
    for page in pages.values():
        page.close()


def test_the_feed_has_each_announcement_for_the_emailer(built):
    _, feed = built
    assert feed["course"] == "COGS 177, Winter 2027"
    items = feed["announcements"]
    assert [a["id"] for a in items] == ["2027-01-05 9:00 AM", "2027-01-07 2:30 PM", "2027-01-19",
                                        "2026-12-20 1:00 PM"]   # no empty one
    assert [a["week"] for a in items] == [1, 1, 3, 1]   # one dated before week 1 belongs to week 1
    assert [a["email"] for a in items] == [True, True, False, True]
    assert items[0]["when"] == "Tue Jan 5 at 9:00 AM" and items[2]["when"] == "Tue Jan 19"
    assert items[2]["url"] == "http://example.test/cogs177/#week-3"
    assert items[0]["text"] == "The first one, with bold text and the lab."
    assert 'href="http://example.test/cogs177/student-lab/"' in items[0]["html"]   # links work in email


def test_newest_first_with_date_and_time(weeks):
    items = weeks[1].locator("[data-announcements] [data-announcement]")
    expect(items).to_have_count(3)
    expect(items.nth(0)).to_contain_text("Thu Jan 7 · 2:30 PM")
    expect(items.nth(0).locator("time")).to_have_attribute("datetime", "2027-01-07")
    expect(items.nth(1)).to_contain_text("Tue Jan 5 · 9:00 AM")
    expect(items.nth(2)).to_contain_text("Sun Dec 20 · 1:00 PM")   # before week 1, so it shows in week 1


def test_text_is_markdown(weeks):
    items = weeks[1].locator("[data-announcement]")
    expect(items.nth(0).locator("a")).to_have_attribute("href", "https://example.test/a")
    expect(items.nth(1).locator("strong")).to_have_text("bold")


def test_a_week_without_announcements_has_no_box(weeks):
    expect(weeks[2].locator("[data-announcements]")).to_have_count(0)


def test_no_time_and_no_text(weeks):
    items = weeks[3].locator("[data-announcement]")
    expect(items).to_have_count(1)   # the one with no text is left out
    expect(items.nth(0)).to_contain_text("Tue Jan 19")
    expect(items.nth(0)).not_to_contain_text("Jan 19 ·")


def test_the_real_announcements_show_in_their_weeks(static_page, site, term):
    """Each week shows as many announcements as announcements.yaml has in its Sunday-to-Sunday range.
    Week 1 also shows the ones dated before it."""
    import datetime
    path = ROOT / "data" / yaml.safe_load((ROOT / "hugo.yaml").read_text())["params"]["term"] / "announcements.yaml"
    items = (yaml.safe_load(path.read_text()) if path.exists() else None) or []
    static_page.goto(site.url)
    for n, w in enumerate(term["calendar"]):
        start = datetime.date.fromisoformat(str(w["release"]))
        mine = [a for a in items if str(a.get("text") or "").strip()
                and (n == 0 or start <= datetime.date.fromisoformat(str(a["date"])))
                and datetime.date.fromisoformat(str(a["date"])) < start + datetime.timedelta(days=7)]
        expect(static_page.locator(f"section#week-{w['week']} [data-announcement]")).to_have_count(len(mine))
