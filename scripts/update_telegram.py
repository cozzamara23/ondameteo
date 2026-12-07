#!/usr/bin/env python3
"""Fetch recent posts from public Telegram channel previews into static JSON."""
from __future__ import annotations

import json
import re
import time
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "telegram"
CHANNELS = {
    "eoltravel": "eoltravel",
    "liberty": "libertylinesmilazzo",
}
MAX_POSTS = 12


class TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        value = data.strip()
        if value:
            self.parts.append(value)

    def text(self):
        return re.sub(r"\s+", " ", " ".join(self.parts)).strip()


class PostParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.posts = []
        self.current = None
        self.capture_text = False
        self.text_depth = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = a.get("class", "").split()
        if tag == "div" and "tgme_widget_message_wrap" in classes:
            self.current = {"text": "", "url": "", "publishedAt": None}
        if self.current is None:
            return
        if tag == "div" and "tgme_widget_message_text" in classes:
            self.capture_text = True
            self.text_depth = 1
        elif self.capture_text and tag in ("br",):
            self.current["text"] += "\n"
        elif self.capture_text and tag in ("div", "p"):
            self.text_depth += 1
        if tag == "a":
            href = a.get("href", "")
            if "tgme_widget_message_date" in classes:
                self.current["url"] = href
            if "tgme_widget_message_date" in classes:
                self.current["date_href"] = href
        if tag == "time" and a.get("datetime"):
            self.current["publishedAt"] = a["datetime"]

    def handle_endtag(self, tag):
        if self.current is None:
            return
        if self.capture_text and tag in ("div", "p"):
            self.text_depth -= 1
            if self.text_depth <= 0:
                self.capture_text = False
        if tag == "div" and self.current is not None and not self.capture_text:
            # The wrapper closes after the message content and metadata.
            pass

    def handle_data(self, data):
        if self.current is not None and self.capture_text:
            self.current["text"] += data

    def handle_startendtag(self, tag, attrs):
        if tag == "br" and self.current is not None and self.capture_text:
            self.current["text"] += "\n"


def parse_posts(html: str, username: str):
    # Telegram wraps each post in a message_wrap div. Isolate those blocks,
    # then extract text and metadata from each block independently.
    blocks = re.findall(
        r'<div class="tgme_widget_message_wrap[^"]*"[^>]*>.*?(?=<div class="tgme_widget_message_wrap|</section>)',
        html,
        flags=re.S,
    )
    posts = []
    for block in blocks:
        id_match = re.search(r'data-post="([^"]+)"', block)
        if not id_match:
            continue
        post_id = id_match.group(1).split("/")[-1]
        text_match = re.search(
            r'<div class="tgme_widget_message_text[^"]*"[^>]*>(.*?)</div>',
            block,
            flags=re.S,
        )
        raw_text = text_match.group(1) if text_match else ""
        raw_text = re.sub(r"<br\s*/?>", "\n", raw_text, flags=re.I)
        raw_text = re.sub(r"</(?:div|p)>", "\n", raw_text, flags=re.I)
        raw_text = re.sub(r"<[^>]+>", " ", raw_text)
        from html import unescape
        text = unescape(raw_text)
        text = re.sub(r"[ \t]+", " ", text)
        text = re.sub(r"\n[ \t]+", "\n", text)
        text = re.sub(r"\n{3,}", "\n\n", text).strip()
        time_match = re.search(r'<time[^>]+datetime="([^"]+)"', block)
        published = time_match.group(1) if time_match else None
        if not published:
            continue
        posts.append({
            "id": post_id,
            "headline": (text.splitlines()[0][:180] if text else "Avviso Telegram"),
            "text": text,
            "publishedAt": published,
            "url": f"https://t.me/{username}/{post_id}",
        })
    # Deduplicate and keep newest first.
    unique = {p["id"]: p for p in posts}
    return sorted(unique.values(), key=lambda p: p["publishedAt"], reverse=True)[:MAX_POSTS]


def fetch_channel(key: str, username: str):
    url = f"https://t.me/s/{username}"
    req = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; OndaMeteo/1.0)"})
    with urlopen(req, timeout=30) as response:
        html = response.read().decode("utf-8", errors="replace")
    items = parse_posts(html, username)
    if not items:
        raise RuntimeError(f"No public posts parsed from @{username}; keeping previous feed")
    payload = {
        "channel": username,
        "channelUrl": f"https://t.me/{username}",
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "items": items,
    }
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / f"{key}.json"
    temporary = target.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(target)
    print(f"@{username}: saved {len(items)} posts to {target}")


def main():
    failures = []
    for key, username in CHANNELS.items():
        try:
            fetch_channel(key, username)
        except Exception as exc:
            failures.append(f"@{username}: {exc}")
            print(f"WARNING: {failures[-1]}")
        time.sleep(2)
    if failures:
        # Keep the workflow green when Telegram is temporarily unavailable;
        # each channel's last successful JSON remains intact.
        print("One or more Telegram feeds were not refreshed: " + "; ".join(failures))


if __name__ == "__main__":
    main()
