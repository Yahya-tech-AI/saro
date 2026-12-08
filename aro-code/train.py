"""Train the model in this folder from corpus.txt.

A character-level transformer trained from scratch on CPU — around ten minutes
for 3,000 steps. The run is deterministic: same corpus + same seed, same
checkpoint.

    python train.py
    python train.py --steps 4000
    python train.py --minutes 20

The checkpoint is written next to this file and holds the weights, the
vocabulary and the config needed to rebuild the network.
"""

import argparse
import json
import math
import time
from pathlib import Path

import torch

from model import AroModel, CHECKPOINT_PATH, MODEL_DIR, MODEL_ID


def load_corpus(path):
    text = Path(path).read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n")
    while "\n\n\n" in text:
        text = text.replace("\n\n\n", "\n\n")
    return text


def main():
    parser = argparse.ArgumentParser(description=f"Train {MODEL_ID}")
    parser.add_argument("--corpus", default="corpus.txt")
    parser.add_argument("--out", default=str(CHECKPOINT_PATH))
    parser.add_argument("--steps", type=int, default=3000)
    parser.add_argument("--minutes", type=float, default=0.0, help="optional time budget")
    parser.add_argument("--batch-size", type=int, default=24)
    parser.add_argument("--block-size", type=int, default=64)
    parser.add_argument("--n-embd", type=int, default=128)
    parser.add_argument("--n-head", type=int, default=4)
    parser.add_argument("--n-layer", type=int, default=3)
    parser.add_argument("--lr", type=float, default=2e-3)
    parser.add_argument("--eval-every", type=int, default=250)
    parser.add_argument("--seed", type=int, default=1337)
    args = parser.parse_args()

    torch.manual_seed(args.seed)

    corpus_path = Path(args.corpus)
    if not corpus_path.is_absolute():
        corpus_path = MODEL_DIR / corpus_path
    if not corpus_path.exists():
        raise SystemExit(f"Corpus not found: {corpus_path}\nRun prepare_corpus.py first.")

    text = load_corpus(corpus_path)
    if len(text) < args.block_size * 10:
        raise SystemExit(f"Corpus is too small ({len(text)} characters).")

    chars = sorted(set(text))
    stoi = {char: i for i, char in enumerate(chars)}
    data = torch.tensor([stoi[char] for char in text], dtype=torch.long)

    split = int(len(data) * 0.9)
    train_data, val_data = data[:split], data[split:]

    def get_batch(name):
        source = train_data if name == "train" else val_data
        if len(source) <= args.block_size:
            source = data
        ix = torch.randint(len(source) - args.block_size, (args.batch_size,))
        x = torch.stack([source[i:i + args.block_size] for i in ix])
        y = torch.stack([source[i + 1:i + args.block_size + 1] for i in ix])
        return x, y

    model = AroModel(
        vocab_size=len(chars),
        n_embd=args.n_embd,
        n_head=args.n_head,
        n_layer=args.n_layer,
        block_size=args.block_size,
    )

    params = sum(p.numel() for p in model.parameters())
    print(f"{MODEL_ID}: {len(text):,} characters, {len(chars)} symbols, {params:,} parameters")
    print(f"Training for up to {args.steps:,} steps on cpu\n")

    optimiser = torch.optim.AdamW(model.parameters(), lr=args.lr, betas=(0.9, 0.95))
    warmup = max(1, int(args.steps * 0.05))
    started = time.time()

    def lr_for(step):
        if step < warmup:
            return args.lr * (step + 1) / warmup
        progress = (step - warmup) / max(1, args.steps - warmup)
        return args.lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * progress)))

    @torch.no_grad()
    def estimate_loss():
        model.eval()
        result = {}
        for name in ("train", "val"):
            losses = [model(*get_batch(name))[1].item() for _ in range(20)]
            result[name] = sum(losses) / len(losses)
        model.train()
        return result

    steps_done = 0

    for step in range(args.steps):
        if args.minutes and (time.time() - started) / 60 >= args.minutes:
            print(f"Time budget reached after {step} steps.")
            break

        for group in optimiser.param_groups:
            group["lr"] = lr_for(step)

        _, loss = model(*get_batch("train"))
        optimiser.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimiser.step()
        steps_done = step + 1

        if step % 100 == 0:
            elapsed = time.time() - started
            print(f"step {step:5d}  loss {loss.item():.3f}  "
                  f"{(step + 1) / elapsed:5.1f} steps/s  {elapsed:5.1f}s")

        if step > 0 and step % args.eval_every == 0:
            metrics = estimate_loss()
            print(f"  eval  train {metrics['train']:.3f}  val {metrics['val']:.3f}")

    metrics = estimate_loss()
    print(f"\nFinal: train {metrics['train']:.3f}  val {metrics['val']:.3f}  "
          f"({steps_done} steps, {time.time() - started:.1f}s)")

    meta = {
        "model_id": MODEL_ID,
        "corpus": corpus_path.name,
        "corpus_chars": len(text),
        "vocab_size": len(chars),
        "parameters": params,
        "steps": steps_done,
        "batch_size": args.batch_size,
        "learning_rate": args.lr,
        "seed": args.seed,
        "train_loss": round(metrics["train"], 4),
        "val_loss": round(metrics["val"], 4),
        "trained_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }

    out_path = Path(args.out)
    torch.save(
        {
            "model_state_dict": model.state_dict(),
            "chars": chars,
            "config": {
                "n_embd": args.n_embd,
                "n_head": args.n_head,
                "n_layer": args.n_layer,
                "block_size": args.block_size,
            },
            "meta": meta,
        },
        out_path,
    )

    print(f"Saved {out_path} ({out_path.stat().st_size / 1024:.0f} KB)")
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
