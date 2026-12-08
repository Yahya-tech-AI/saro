# aro-code

A small language model from the Aro Mini family, trained from scratch on the
Saro TypeScript source. Same architecture as [`aro-mini`](../aro-mini): a
character-level transformer with causal self-attention.

| | |
| --- | --- |
| Model | `aro-code-v0.2` |
| Parameters | 630,896 |
| Training text | 145,013 characters — 20 `.ts`, `.tsx`, `.js` and `.html` files from this repo |
| Training | 3,000 steps, batch 24, context 64, 3 layers, CPU only (~10 minutes) |
| Loss | train 0.45 · validation 1.44 |
| Checkpoint | `aro_code_v0_2.pt` (2.5 MB) |

## Files

| File | What it does |
| --- | --- |
| `model.py` | the transformer plus `load_model()` and `generate_text()` |
| `prepare_corpus.py` | rebuilds `corpus.txt` from this repository |
| `train.py` | trains a checkpoint from `corpus.txt` |
| `server.py` | FastAPI server with `POST /v1/generate` |

## Train it

```bash
pip install -r requirements.txt
python prepare_corpus.py        # rebuild corpus.txt from this repo
python train.py                 # ~10 minutes on 2 CPU cores
python train.py --steps 4000    # longer run
```

The run is deterministic: the same corpus and seed produce the same checkpoint.
Every checkpoint stores its own vocabulary and config, so `model.py` always
knows how to rebuild the network. `corpus.txt` and the `.pt` checkpoint are
built locally and are not committed.

## Use it

```bash
python model.py         # interactive prompt
python server.py        # API on http://127.0.0.1:8000 (set ARO_PORT to change)
```

```bash
curl -s localhost:8000/v1/generate \
  -H 'content-type: application/json' \
  -d '{"prompt":"export async function","max_new_tokens":120}'
```

## What it can and cannot do

It continues text one character at a time, so it reproduces the *shape* of this
codebase — imports, exports, JSX fragments, route handlers — not its reasoning.
The corpus is small, so the model memorises much of it: train loss is far below
validation loss. It is a demonstration model, not a coding assistant.
