"""Build corpus.txt for aro-code from this repository's TypeScript source.

    python prepare_corpus.py

Reads app/, lib/ and types/ one level up and writes every .ts / .tsx file, in
path order, with a `// path` header before each file.
"""

from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
PATTERNS = ["app/**/*.ts", "app/**/*.tsx", "lib/**/*.ts", "types/**/*.ts", "*.ts", "*.mjs", "*.js", "files/*.js", "files/*.html"]
SKIP = ("node_modules", ".next", ".tmp", "__pycache__")


def main():
    files = sorted({p for pattern in PATTERNS for p in REPO.glob(pattern) if p.is_file()})
    chunks = []

    for path in files:
        rel = path.relative_to(REPO)
        if any(part in str(rel) for part in SKIP):
            continue
        chunks.append(f"// {rel}\n{path.read_text(encoding='utf-8', errors='replace').rstrip()}")

    corpus = "\n\n".join(chunks) + "\n"
    out = HERE / "corpus.txt"
    out.write_text(corpus, encoding="utf-8")
    print(f"Wrote {out} — {len(corpus):,} characters from {len(chunks)} files")


if __name__ == "__main__":
    main()
