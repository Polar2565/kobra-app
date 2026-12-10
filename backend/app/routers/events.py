import asyncio
import json
from datetime import datetime, timezone
from fastapi import APIRouter, Query, Request
from fastapi.responses import StreamingResponse

from app.services.sse_manager import sse_broker

router = APIRouter(prefix="/api/events", tags=["Tiempo Real (SSE)"])


@router.get("/stream")
async def stream_events(
    request: Request,
    token: str | None = Query(default=None),
) -> StreamingResponse:
    subscriber = sse_broker.subscribe(token_filter=token)

    async def event_generator():
        try:
            init_payload = json.dumps(
                {
                    "event": "connected",
                    "scope": token or "global",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                }
            )
            yield f"event: connected\ndata: {init_payload}\n\n"

            while True:
                if await request.is_disconnected():
                    break
                try:
                    message = await asyncio.wait_for(subscriber.queue.get(), timeout=15.0)
                    yield message
                except asyncio.TimeoutError:
                    yield ": keepalive\n\n"
        finally:
            sse_broker.unsubscribe(subscriber)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
