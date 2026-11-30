"""Build corpus.txt for aro-research from Wikipedia article extracts.

    python prepare_corpus.py

Uses the public MediaWiki API (no key). Text is CC BY-SA 4.0, (c) Wikipedia
contributors. The result is capped at 220,000 characters, the same size the
published checkpoint was trained on.
"""

import json
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent

TITLES = [
    "Machine learning", "Photosynthesis", "Black hole", "Roman Empire",
    "Immune system", "Plate tectonics", "Climate", "Evolution",
    "Vaccine", "Internet", "Solar System", "Renaissance",
    "Algebra", "DNA", "Ocean", "Volcano", "Democracy", "Printing press",
    "Electricity", "Neural network", "Gravity", "Cell (biology)",
    "Industrial Revolution", "Mathematics", "Magnetic field",
    "Economics", "Brain", "Virus", "Atom", "Language",
]

MAX_CHARS = 220_000
USER_AGENT = "Saro-corpus-builder/1.0 (training data)"


def fetch(title):
    query = urllib.parse.urlencode({
        "action": "query",
        "format": "json",
        "prop": "extracts",
        "explaintext": "1",
        "exlimit": "1",
        "redirects": "1",
        "titles": title,
    })
    request = urllib.request.Request(
        "https://en.wikipedia.org/w/api.php?" + query,
        headers={"User-Agent": USER_AGENT},
    )

    with urllib.request.urlopen(request, timeout=60) as response:
        data = json.load(response)

    for page in data["query"]["pages"].values():
        text = page.get("extract", "").strip()
        if len(text) > 800:
            return "## " + page["title"] + "\n\n" + text

    return None


def main():
    parts = []

    for title in TITLES:
        try:
            section = fetch(title)
        except Exception as error:  # noqa: BLE001
            print(f"skip {title}: {error}")
            continue

        if section:
            parts.append(section)
            print(f"ok   {title} ({len(section):,} chars)")

    text = "\n\n".join(parts)
    while "\n\n\n" in text:
        text = text.replace("\n\n\n", "\n\n")

    text = text[:MAX_CHARS].strip() + "\n"

    out = HERE / "corpus.txt"
    out.write_text(text, encoding="utf-8")

    print(f"\nWrote {out} — {len(text):,} characters")


if __name__ == "__main__":
    main()
