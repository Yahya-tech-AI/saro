"""Aro Mini family — inference engine.

Character-level transformer, same architecture as `aro-mini`. Each folder of the
family (aro-code, aro-research, aro-buddy) holds its own checkpoint and
vocabulary, so this file is identical everywhere.

Checkpoint keys: model_state_dict, chars, config, meta
Python 3.10+ / PyTorch 2.x
"""

from pathlib import Path

import torch
import torch.nn as nn
import torch.nn.functional as F

MODEL_DIR = Path(__file__).resolve().parent
MODEL_SLUG = MODEL_DIR.name                      # "aro-code"
MODEL_ID = f"{MODEL_SLUG}-v0.1"
CHECKPOINT_PATH = MODEL_DIR / (MODEL_SLUG.replace("-", "_") + "_v0_1.pt")

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")


class Head(nn.Module):
    """One self-attention head with a causal mask."""

    def __init__(self, n_embd, n_head, block_size):
        super().__init__()
        self.head_size = n_embd // n_head
        self.key = nn.Linear(n_embd, self.head_size, bias=False)
        self.query = nn.Linear(n_embd, self.head_size, bias=False)
        self.value = nn.Linear(n_embd, self.head_size, bias=False)
        self.register_buffer(
            "mask",
            torch.tril(torch.ones(block_size, block_size, dtype=torch.bool)),
            persistent=False,
        )

    def forward(self, x):
        seq_len = x.shape[1]
        q, k, v = self.query(x), self.key(x), self.value(x)

        weights = q @ k.transpose(-2, -1) * (self.head_size ** -0.5)
        # Never attend to future characters.
        weights = weights.masked_fill(~self.mask[:seq_len, :seq_len], float("-inf"))

        return F.softmax(weights, dim=-1) @ v


class MultiHeadAttention(nn.Module):
    def __init__(self, n_embd, n_head, block_size):
        super().__init__()
        self.heads = nn.ModuleList([Head(n_embd, n_head, block_size) for _ in range(n_head)])
        self.proj = nn.Linear(n_embd, n_embd)

    def forward(self, x):
        return self.proj(torch.cat([head(x) for head in self.heads], dim=-1))


class FeedForward(nn.Module):
    def __init__(self, n_embd):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(n_embd, 4 * n_embd),
            nn.ReLU(),
            nn.Linear(4 * n_embd, n_embd),
        )

    def forward(self, x):
        return self.net(x)


class Block(nn.Module):
    """Transformer block with pre-layer normalisation."""

    def __init__(self, n_embd, n_head, block_size):
        super().__init__()
        self.attn = MultiHeadAttention(n_embd, n_head, block_size)
        self.ffwd = FeedForward(n_embd)
        self.ln1 = nn.LayerNorm(n_embd)
        self.ln2 = nn.LayerNorm(n_embd)

    def forward(self, x):
        x = x + self.attn(self.ln1(x))
        return x + self.ffwd(self.ln2(x))


class AroModel(nn.Module):
    def __init__(self, vocab_size, n_embd=96, n_head=4, n_layer=2, block_size=64):
        super().__init__()
        self.block_size = block_size
        self.token_embedding = nn.Embedding(vocab_size, n_embd)
        self.position_embedding = nn.Embedding(block_size, n_embd)
        self.blocks = nn.Sequential(
            *[Block(n_embd, n_head, block_size) for _ in range(n_layer)]
        )
        self.final_ln = nn.LayerNorm(n_embd)
        self.lm_head = nn.Linear(n_embd, vocab_size)

    def forward(self, idx, targets=None):
        _, seq_len = idx.shape
        if seq_len > self.block_size:
            raise ValueError(f"Input length {seq_len} exceeds context window {self.block_size}.")

        positions = torch.arange(seq_len, device=idx.device)
        x = self.token_embedding(idx) + self.position_embedding(positions)
        logits = self.lm_head(self.final_ln(self.blocks(x)))

        loss = None
        if targets is not None:
            loss = F.cross_entropy(
                logits.reshape(-1, logits.size(-1)),
                targets.reshape(-1),
            )

        return logits, loss

    @torch.no_grad()
    def generate(self, idx, max_new_tokens=200, temperature=0.8, top_k=None):
        if temperature <= 0:
            raise ValueError("temperature must be greater than zero")

        for _ in range(max_new_tokens):
            logits, _ = self(idx[:, -self.block_size:])
            logits = logits[:, -1, :] / temperature

            if top_k is not None:
                k = min(top_k, logits.size(-1))
                cutoff = torch.topk(logits, k, dim=-1).values[:, -1:]
                logits = logits.masked_fill(logits < cutoff, float("-inf"))

            next_token = torch.multinomial(F.softmax(logits, dim=-1), num_samples=1)
            idx = torch.cat((idx, next_token), dim=1)

        return idx


def load_model(checkpoint_path=CHECKPOINT_PATH):
    """Load the checkpoint in this folder. Returns (model, stoi, itos)."""

    checkpoint_path = Path(checkpoint_path)
    if not checkpoint_path.exists():
        raise FileNotFoundError(
            f"Checkpoint not found: {checkpoint_path}\n"
            "Run `python prepare_corpus.py` then `python train.py` in this folder."
        )

    checkpoint = torch.load(checkpoint_path, map_location=DEVICE, weights_only=True)
    chars = checkpoint["chars"]
    config = checkpoint["config"]

    model = AroModel(
        vocab_size=len(chars),
        n_embd=config.get("n_embd", 96),
        n_head=config.get("n_head", 4),
        n_layer=config.get("n_layer", 2),
        block_size=config.get("block_size", 64),
    )
    model.load_state_dict(checkpoint["model_state_dict"])
    model.to(DEVICE).eval()

    return model, {c: i for i, c in enumerate(chars)}, {i: c for i, c in enumerate(chars)}


def generate_text(model, stoi, itos, prompt="", max_new_tokens=200, temperature=0.8, top_k=None):
    """Generate text, including the prompt. Unknown prompt characters are skipped."""

    encoded = [stoi[char] for char in prompt if char in stoi] or [0]
    idx = torch.tensor([encoded], dtype=torch.long, device=DEVICE)
    out = model.generate(idx, max_new_tokens=max_new_tokens, temperature=temperature, top_k=top_k)

    return "".join(itos[int(token)] for token in out[0])


if __name__ == "__main__":
    print(f"Loading {MODEL_ID}...")
    model, stoi, itos = load_model()
    print(f"Model loaded on {DEVICE}; vocabulary {len(stoi)}. Type 'exit' to quit.\n")

    while True:
        prompt = input("You > ")
        if prompt.strip().lower() == "exit":
            break
        print(f"{MODEL_ID} > {generate_text(model, stoi, itos, prompt, 200, 0.8, 20)}\n")
