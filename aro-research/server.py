"""Aro Mini family — API server (FastAPI + PyTorch).

Every folder serves the same API on its own port:

    POST /v1/generate   {"prompt": "...", "max_new_tokens": 200}
    GET  /health
    GET  /v1/models

    python server.py                 # http://127.0.0.1:8000
    ARO_PORT=8010 python server.py
"""

import logging
import os
from contextlib import asynccontextmanager

import torch
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from model import DEVICE, MODEL_ID, generate_text, load_model

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(MODEL_ID)

model = stoi = itos = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model, stoi, itos

    logger.info("Loading %s...", MODEL_ID)
    try:
        model, stoi, itos = load_model()
    except Exception:
        logger.exception("Failed to load %s", MODEL_ID)
        raise
    logger.info("%s loaded on %s", MODEL_ID, DEVICE)

    yield

    model = stoi = itos = None
    logger.info("%s stopped", MODEL_ID)


app = FastAPI(title=f"{MODEL_ID} API", version="0.1.0", lifespan=lifespan)


class GenerateRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)
    max_new_tokens: int = Field(default=200, ge=1, le=500)
    temperature: float = Field(default=0.8, gt=0, le=2.0)
    top_k: int = Field(default=20, ge=1, le=100)


class GenerateResponse(BaseModel):
    model: str
    response: str
    device: str


@app.get("/")
def root():
    return {
        "name": MODEL_ID,
        "version": "0.1.0",
        "status": "online" if model is not None else "loading",
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {
        "status": "healthy" if model is not None else "loading",
        "model_loaded": model is not None,
        "device": str(DEVICE),
    }


@app.get("/v1/models")
def list_models():
    return {
        "object": "list",
        "data": [{
            "id": MODEL_ID,
            "object": "model",
            "owned_by": "aro",
            "status": "ready" if model is not None else "loading",
        }],
    }


@app.post("/v1/generate", response_model=GenerateResponse)
def generate(request: GenerateRequest):
    if model is None:
        raise HTTPException(status_code=503, detail=f"{MODEL_ID} is not ready")

    try:
        with torch.inference_mode():
            result = generate_text(
                model=model,
                stoi=stoi,
                itos=itos,
                prompt=request.prompt,
                max_new_tokens=request.max_new_tokens,
                temperature=request.temperature,
                top_k=request.top_k,
            )
    except Exception:
        logger.exception("Generation failed")
        raise HTTPException(status_code=500, detail=f"{MODEL_ID} generation failed")

    # Return only the continuation; the raw output repeats the prompt.
    return GenerateResponse(
        model=MODEL_ID,
        response=result[len(request.prompt):],
        device=str(DEVICE),
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "server:app",
        host=os.getenv("ARO_HOST", "127.0.0.1"),
        port=int(os.getenv("ARO_PORT", "8000")),
        reload=False,
    )
