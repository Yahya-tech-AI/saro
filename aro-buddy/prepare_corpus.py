"""Build corpus.txt for aro-buddy from public-domain Project Gutenberg texts.

    python prepare_corpus.py

Downloads the NLTK `gutenberg` corpus package (a mirror of Project Gutenberg
texts) and concatenates the two books the checkpoint was trained on:

    carroll-alice.txt        Alice's Adventures in Wonderland (1865)
    burgess-busterbrown.txt  Buster Brown (Thornton W. Burgess, 1912)

Both are public domain in the United States. The result is capped at 200,000
characters, the same size the published checkpoint was trained on.
"""

import io
import re
import urllib.request
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent

SOURCE = "https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/gutenberg.zip"
BOOKS = ["carroll-alice.txt", "burgess-busterbrown.txt"]
MAX_CHARS = 200_000


def main():
    print("Downloading Project Gutenberg texts...")

    with urllib.request.urlopen(SOURCE, timeout=120) as response:
        archive = zipfile.ZipFile(io.BytesIO(response.read()))

    parts = []

    for name in BOOKS:
        member = f"gutenberg/{name}"
        if member not in archive.namelist():
            raise SystemExit(f"{member} missing from the archive")

        text = archive.read(member).decode("utf-8", errors="replace")

        # Trim the Project Gutenberg header and footer.
        start = text.find("*** START OF")
        if start != -1:
            start = text.find("\n", text.find("\n", start) + 1)
            text = text[start:]

        end = text.find("*** END OF")
        if end != -1:
            text = text[:end]

        text = re.sub(r"\n{3,}", "\n\n", text).strip()
        parts.append(text)
        print(f"ok   {name} ({len(text):,} chars)")

    text = "\n\n".join(parts)

    # The published checkpoint started at the first sentence of Alice.
    marker = text.find("Alice was beginning")
    if marker != -1:
        text = text[marker:]

    text = text[:MAX_CHARS].strip() + "\n"

    out = HERE / "corpus.txt"
    out.write_text(text, encoding="utf-8")

    print(f"\nWrote {out} — {len(text):,} characters")


if __name__ == "__main__":
    main()
