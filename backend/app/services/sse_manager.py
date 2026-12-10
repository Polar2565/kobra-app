import asyncio
import json
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any


@dataclass(eq=False)
class Subscriber:
    queue: asyncio.Queue[str]
    token_filter: str | None = None


class SSEEventBroker:
    """In-memory pub/sub broker for Server-Sent Events (SSE)."""

    def __init__(self) -> None:
        self._subscribers: set[Subscriber] = set()
        self._loop: asyncio.AbstractEventLoop | None = None

    def bind_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    def subscribe(self, token_filter: str | None = None) -> Subscriber:
        try:
            self._loop = asyncio.get_running_loop()
        except RuntimeError:
            pass
        subscriber = Subscriber(queue=asyncio.Queue(maxsize=100), token_filter=token_filter)
        self._subscribers.add(subscriber)
        return subscriber

    def unsubscribe(self, subscriber: Subscriber) -> None:
        self._subscribers.discard(subscriber)

    def _enqueue(self, message: str, token: str | None) -> None:
        dead: list[Subscriber] = []
        for sub in list(self._subscribers):
            if sub.token_filter and token and sub.token_filter != token:
                continue
            if sub.token_filter and token is None:
                continue
            try:
                sub.queue.put_nowait(message)
            except asyncio.QueueFull:
                dead.append(sub)
        for sub in dead:
            self._subscribers.discard(sub)

    def publish(self, event_type: str, data: dict[str, Any], token: str | None = None) -> None:
        payload = {
            "event": event_type,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            **data,
        }
        message = f"event: {event_type}\ndata: {json.dumps(payload, default=str)}\n\n"

        if self._loop and self._loop.is_running():
            self._loop.call_soon_threadsafe(self._enqueue, message, token)
        else:
            self._enqueue(message, token)

    @property
    def active_connections(self) -> int:
        return len(self._subscribers)


sse_broker = SSEEventBroker()
