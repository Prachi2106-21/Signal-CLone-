from collections import defaultdict
from typing import Dict, Set

from fastapi import WebSocket


class ConnectionManager:
    """Keeps track of live sockets per user (a user may have several tabs)."""

    def __init__(self):
        self.active: Dict[int, Set[WebSocket]] = defaultdict(set)

    async def connect(self, user_id: int, ws: WebSocket):
        await ws.accept()
        self.active[user_id].add(ws)

    def disconnect(self, user_id: int, ws: WebSocket):
        self.active[user_id].discard(ws)
        if not self.active[user_id]:
            del self.active[user_id]

    def is_online(self, user_id: int) -> bool:
        return user_id in self.active

    async def send(self, user_id: int, event: dict):
        for ws in list(self.active.get(user_id, [])):
            try:
                await ws.send_json(event)
            except Exception:
                self.disconnect(user_id, ws)

    async def send_many(self, user_ids, event: dict):
        for uid in user_ids:
            await self.send(uid, event)

    async def broadcast(self, event: dict):
        await self.send_many(list(self.active.keys()), event)


manager = ConnectionManager()
