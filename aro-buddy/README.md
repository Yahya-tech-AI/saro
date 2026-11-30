# aro-buddy

A small language model from the Aro Mini family, trained from scratch on
conversational, story-telling prose. Same architecture as
[`aro-mini`](../aro-mini): a character-level transformer with causal
self-attention.

| | |
| --- | --- |
| Model | `aro-buddy-v0.1` |
| Parameters | 244,301 |
| Training text | 200,001 characters — *Alice's Adventures in Wonderland* (Lewis Carroll) and *Buster Brown* (Thornton W. Burgess) |
| Training | 2,200 steps, batch 24, context 64, CPU only (~2 minutes) |
| Loss | train 1.30 · validation 1.56 |
| Checkpoint | `aro_buddy_v0_1.pt` (973 KB) |

Both books are public domain and come from the Project Gutenberg texts in the
NLTK `gutenberg` corpus.

## Files

| File | What it does |
| --- | --- |
| `model.py` | the transformer plus `load_model()` and `generate_text()` |
| `prepare_corpus.py` | downloads the two books into `corpus.txt` |
| `train.py` | trains a checkpoint from `corpus.txt` |
| `server.py` | FastAPI server with `POST /v1/generate` |

## Train it

```bash
pip install -r requirements.txt
python prepare_corpus.py        # download the two books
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
  -d '{"prompt":"Alice looked at the","max_new_tokens":160}'
```

## What it can and cannot do

It writes dialogue-shaped prose — quotation marks, questions, the rhythm of a
conversation. It does not hold a conversation: there is no memory, no
instruction-following and no facts behind the words. It is a style demo.
