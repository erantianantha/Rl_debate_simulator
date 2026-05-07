"""
main.py — FastAPI application with REST + WebSocket endpoints.
"""
import asyncio
import json
from contextlib import asynccontextmanager
from typing import Set

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.core.config import CORS_ORIGINS, API_HOST, API_PORT, DEBUG
import app.core.config as config
from app.rl.trainer import DebateTrainer
from app.api.endpoints import router as debate_router

# ── WebSocket connection manager ─────────────────────────────────────────────
class ConnectionManager:
    def __init__(self):
        self.active: Set[WebSocket] = set()

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.add(ws)

    def disconnect(self, ws: WebSocket):
        self.active.discard(ws)

    async def broadcast(self, data: dict):
        message = json.dumps(data)
        dead = set()
        for ws in list(self.active):
            try:
                await ws.send_text(message)
            except Exception:
                dead.add(ws)
        self.active -= dead


manager = ConnectionManager()

async def broadcast_fn(data: dict):
    await manager.broadcast(data)

trainer = DebateTrainer(broadcast_fn=broadcast_fn)


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    trainer.stop()


app = FastAPI(
    title="AI Debate Simulator API",
    version="1.0.0",
    description="Multi-Agent RL Debate Environment — REST + WebSocket API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(debate_router, prefix="/api")


# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"status": "ok", "service": "AI Debate Simulator API", "version": "1.0.0"}


# ── Training REST endpoints ───────────────────────────────────────────────────
class TrainingConfig(BaseModel):
    learning_rate:    float | None = None
    gamma:            float | None = None
    total_timesteps:  int   | None = None
    topic:            str   | None = None
    reward_weights: dict    | None = None
    self_play:        bool  | None = None


@app.post("/training/start")
async def start_training(request: Request, cfg: TrainingConfig | None = None):
    if request.headers.get("x-openrouter-key"):
        config.OPENROUTER_API_KEY = request.headers.get("x-openrouter-key")
    if request.headers.get("x-google-key"):
        config.GOOGLE_API_KEY = request.headers.get("x-google-key")
    if cfg:
        trainer.update_config({k: v for k, v in cfg.model_dump().items() if v is not None})
    loop = asyncio.get_event_loop()
    return trainer.start(loop=loop)


@app.post("/training/pause")
def pause_training():
    trainer.pause()
    return {"status": "paused"}


@app.post("/training/resume")
def resume_training():
    trainer.resume()
    return {"status": "resumed"}


@app.post("/training/stop")
def stop_training():
    trainer.stop()
    return {"status": "stopped"}


@app.post("/training/reset")
def reset_training():
    trainer.reset()
    return {"status": "reset"}


@app.get("/training/metrics")
def get_metrics():
    return trainer.get_metrics()


@app.patch("/training/config")
def update_config(cfg: TrainingConfig):
    trainer.update_config({k: v for k, v in cfg.model_dump().items() if v is not None})
    return {"status": "updated", "config": trainer.config}


@app.get("/training/config")
def get_config():
    return trainer.config


# ── WebSocket ─────────────────────────────────────────────────────────────────
@app.websocket("/ws/training")
async def ws_training(websocket: WebSocket):
    await manager.connect(websocket)
    # Send current metrics immediately on connect
    await websocket.send_text(json.dumps(trainer.get_metrics()))
    try:
        while True:
            # Keep connection alive; client can send ping
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))
    except WebSocketDisconnect:
        manager.disconnect(websocket)
