from datetime import datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from ..auth import user_from_token
from ..database import SessionLocal
from ..models import Member, User
from ..serializers import iso
from ..services import create_message, mark_delivered, mark_read
from ..ws import manager
from .ws_events import notify_new_message, notify_status

router = APIRouter()


@router.websocket("/ws")
async def websocket_endpoint(ws: WebSocket, token: str):
    """Client events: message | typing | read.  See README for the protocol.

    A fresh DB session is opened per event so a long-lived socket never
    holds a transaction (and therefore a lock) open.
    """
    with SessionLocal() as db:
        user = user_from_token(db, token)
        uid, name = (user.id, user.display_name) if user else (None, None)
    if uid is None:
        await ws.close(code=4401)
        return

    await manager.connect(uid, ws)
    await manager.broadcast({"type": "presence", "user_id": uid, "online": True,
                             "last_seen": None})
    with SessionLocal() as db:  # everything sent while offline is now delivered
        await notify_status(mark_delivered(db, uid))
    try:
        while True:
            event = await ws.receive_json()
            kind, conv_id = event.get("type"), event.get("conversation_id")
            with SessionLocal() as db:
                try:
                    user = db.get(User, uid)
                    if kind == "message":
                        msg = create_message(db, user, conv_id, event.get("body", ""),
                                             event.get("reply_to_id"))
                        await ws.send_json({"type": "message_ack",
                                            "temp_id": event.get("temp_id"),
                                            "message_id": msg.id})
                        await notify_new_message(db, msg)
                    elif kind == "typing":
                        others = [m.user_id for m in
                                  db.query(Member).filter_by(conversation_id=conv_id)
                                  if m.user_id != uid]
                        await manager.send_many(others, {
                            "type": "typing", "conversation_id": conv_id,
                            "user_id": uid, "name": name,
                            "is_typing": bool(event.get("is_typing"))})
                    elif kind == "read":
                        await notify_status(mark_read(db, user, conv_id))
                except Exception as exc:  # a bad event must not kill the socket
                    db.rollback()
                    await ws.send_json({"type": "error",
                                        "detail": str(getattr(exc, "detail", exc))})
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(uid, ws)
        with SessionLocal() as db:
            u = db.get(User, uid)
            u.last_seen = datetime.utcnow()
            db.commit()
            seen = iso(u.last_seen)
        if not manager.is_online(uid):
            await manager.broadcast({"type": "presence", "user_id": uid,
                                     "online": False, "last_seen": seen})
