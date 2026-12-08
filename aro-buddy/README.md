# aro-buddy

A small language model from the Aro Mini family, trained from scratch on
conversational, story-telling prose. Same architecture as
[`aro-mini`](../aro-mini): a character-level transformer with causal
self-attention.

| | |
| --- | --- |
| Model | `aro-buddy-v0.2` |
| Parameters | 621,901 |
| Training text | 198,808 characters — *Alice's Adventures in Wonderland* (Lewis Carroll) and *Buster Brown* (Thornton W. Burgess) |
| Training | 3,000 steps, batch 24, context 64, 3 layers, CPU only (~6 minutes) |
| Loss | train 1.10 · validation 1.45 |
| Checkpoint | `aro_buddy_v0_2.pt` (2.5 MB) |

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
python train.py                 # ~6 minutes on 2 CPU cores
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
