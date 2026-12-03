#!/usr/bin/env python3
"""
Update the /books page from a Goodreads library export.

Goodreads switched off its RSS feeds (November 2026) and shelf pages now need a
login, so the site can no longer fetch books by itself. Instead:

  1. Goodreads → My Books → Import and export → Export Library, then download
     the file (goodreads_library_export.csv).
  2. npm run books                       # newest export in ~/Downloads
     npm run books -- path/to/export.csv # or a specific file

This rewrites src/data/books.json. Commit and push it to update the site.

Only the `read` and `to-read` shelves go in, and only the fields the page shows: title,
author, rating, review, dates and a cover URL. Private notes, other shelves and
the rest of the export never leave your machine. The review markup is
sanitized at build time by src/lib/books.ts, not here.

Covers aren't in the export. A book already in books.json keeps its cover; a
new one gets the og:image from its (public) Goodreads book page.
"""
from __future__ import annotations

import argparse
import csv
import glob
import html
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "src", "data")
BOOKS_JSON = os.path.join(DATA, "books.json")
UA = "Mozilla/5.0 (personal site book import)"
# Shelves that go on the page: the reading log and the want-to-read row.
SHELVES = ("read", "to-read")


def newest_export() -> str:
    files = glob.glob(os.path.expanduser("~/Downloads/goodreads_library_export*.csv"))
    if not files:
        sys.exit("No goodreads_library_export*.csv in ~/Downloads. Pass the file's path.")
    return max(files, key=os.path.getmtime)


def iso_date(value: str) -> str | None:
    # Export dates look like 2026/11/18.
    value = (value or "").strip()
    if not value:
        return None
    for fmt in ("%Y/%m/%d", "%Y-%m-%d"):
        try:
            d = datetime.strptime(value, fmt).replace(tzinfo=timezone.utc)
            return d.strftime("%Y-%m-%dT00:00:00.000Z")
        except ValueError:
            pass
    return None


def rating(value: str) -> float | int:
    # "4.0", "4.5" or "0" (unrated). Goodreads has half stars; whole ones stay ints.
    n = float(value or 0)
    return int(n) if n.is_integer() else n


def review_html(raw: str) -> str:
    """Turn Goodreads' review syntax into the HTML the RSS feed used to carry."""
    text = raw or ""
    # Book and author tags became links in the feed. You type [book:Title|123];
    # the export stores [b:Title|123|Title|Author|cover url|work id].
    text = re.sub(
        r"\[(?:b|book):([^\]|]+)\|(\d+)[^\]]*\]",
        lambda m: f'<a href="https://www.goodreads.com/book/show/{m[2]}">{html.escape(m[1])}</a>',
        text,
    )
    text = re.sub(
        r"\[(?:a|author):([^\]|]+)\|(\d+)[^\]]*\]",
        lambda m: f'<a href="https://www.goodreads.com/author/show/{m[2]}">{html.escape(m[1])}</a>',
        text,
    )
    text = re.sub(r"\[/?spoiler\]", "", text)
    # Line breaks come through as <br/> already; any bare newlines get the same.
    text = text.replace("\r\n", "\n").replace("\n", "<br />")
    return text.strip()


def fetch_cover(book_id: str) -> str:
    try:
        req = urllib.request.Request(f"https://www.goodreads.com/book/show/{book_id}", headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=20) as res:
            page = res.read().decode("utf-8", "replace")
        m = re.search(r'property="og:image" content="([^"]+)"', page) or re.search(r'og:image" content="([^"]+)"', page)
        return html.unescape(m[1]) if m else ""
    except Exception as e:  # a missing cover is fine, the page shows the title instead
        print(f"  no cover for {book_id}: {e}", file=sys.stderr)
        return ""


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("export", nargs="?", help="Goodreads export CSV (default: newest in ~/Downloads)")
    args = ap.parse_args()

    path = args.export or newest_export()
    print(f"Reading {path}")

    old = {}
    if os.path.exists(BOOKS_JSON):
        with open(BOOKS_JSON, encoding="utf-8") as f:
            old = {b["id"]: b for b in json.load(f).get("books", [])}

    with open(path, newline="", encoding="utf-8-sig") as f:
        rows = [r for r in csv.DictReader(f) if r.get("Exclusive Shelf") in SHELVES]
    if not rows:
        sys.exit("No books on the read shelf in that file. Is it a Goodreads library export?")

    books = []
    for r in rows:
        book_id = r["Book Id"].strip()
        image = old.get(book_id, {}).get("imageUrl") or fetch_cover(book_id)
        added = iso_date(r.get("Date Added", "")) or datetime.now(timezone.utc).strftime("%Y-%m-%dT00:00:00.000Z")
        books.append({
            "id": book_id,
            "shelf": r["Exclusive Shelf"],
            "title": r["Title"].strip(),
            "author": r["Author"].strip(),
            "imageUrl": image,
            "rating": rating(r.get("My Rating", "")),
            "reviewHtml": review_html(r.get("My Review", "")),
            "readAt": iso_date(r.get("Date Read", "")),
            "addedAt": added,
        })
    books.sort(key=lambda b: b["readAt"] or b["addedAt"], reverse=True)

    new = [b["title"] for b in books if b["id"] not in old]
    gone = [b["title"] for i, b in old.items() if i not in {x["id"] for x in books}]
    changed = [b["title"] for b in books if b["id"] in old
               and (old[b["id"]].get("rating") != b["rating"] or old[b["id"]].get("readAt") != b["readAt"])]

    with open(BOOKS_JSON, "w", encoding="utf-8") as f:
        json.dump({"fetchedAt": datetime.now(timezone.utc).isoformat(), "source": "goodreads-export", "books": books},
                  f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"{sum(b['shelf'] == 'read' for b in books)} read, {sum(b['shelf'] == 'to-read' for b in books)} to read. New: {len(new)}, removed: {len(gone)}, rating/date changed: {len(changed)}.")
    for t in new:
        print(f"  + {t}")
    for t in gone:
        print(f"  - {t}")
    latest = next((b for b in books if b["reviewHtml"]), None)
    if latest:
        print(f"Latest review on the page: {latest['title']}")

    print("Wrote src/data/books.json. Commit and push it to update the site.")

if __name__ == "__main__":
    main()
