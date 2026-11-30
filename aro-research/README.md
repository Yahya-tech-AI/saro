# aro-research

A small language model from the Aro Mini family, trained from scratch on
encyclopedic prose. Same architecture as [`aro-mini`](../aro-mini): a
character-level transformer with causal self-attention.

| | |
| --- | --- |
| Model | `aro-research-v0.1` |
| Parameters | 254,337 |
| Training text | 220,001 characters — plain-text Wikipedia article extracts |
| Training | 2,200 steps, batch 24, context 64, CPU only (~2 minutes) |
| Loss | train 1.31 · validation 1.87 |
| Checkpoint | `aro_research_v0_1.pt` (1.0 MB) |

The corpus is built from Wikipedia article extracts (CC BY-SA 4.0), covering
science, history and technology topics.

## Files

| File | What it does |
| --- | --- |
| `model.py` | the transformer plus `load_model()` and `generate_text()` |
| `prepare_corpus.py` | downloads the article extracts into `corpus.txt` |
| `train.py` | trains a checkpoint from `corpus.txt` |
| `server.py` | FastAPI server with `POST /v1/generate` |

## Train it

```bash
pip install -r requirements.txt
python prepare_corpus.py        # download the article extracts
python train.py                 # ~2 minutes on 2 CPU cores
python train.py --steps 4000    # longer run
```

`corpus.txt` and the `.pt` checkpoint are built locally and are not committed.

## Use it

```bash
python model.py         # interactive prompt
python server.py        # API on http://127.0.0.1:8000 (set ARO_PORT to change)
```

```bash
curl -s localhost:8000/v1/generate \
  -H 'content-type: application/json' \
  -d '{"prompt":"The climate of the planet","max_new_tokens":200}'
```

## What it can and cannot do

It produces encyclopedic-looking sentences: long, formal, full of the vocabulary
of science and history. It does not know facts — anything it states may be
invented. Treat its output as a style demo, not a source.
