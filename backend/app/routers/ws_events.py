"""Server -> client push helpers used by both REST routes and the socket."""
from ..serializers import message_out, message_status
from ..services import mark_delivered
from ..ws import manager


async def notify_new_message(db, msg):
    """Push to online recipients, mark delivered, tell the sender."""
    payload = message_out(msg)
    recipients = [r.user_id for r in msg.receipts]
    online = [uid for uid in recipients if manager.is_online(uid)]
    await manager.send_many(online, {"type": "message_new", "message": payload})
    await manager.send(msg.sender_id, {"type": "message_new", "message": payload})
    if online:
        delivered = mark_delivered_for(db, online, msg.id)
        await notify_status(delivered)


def mark_delivered_for(db, user_ids, message_id):
    out = []
    for uid in user_ids:
        out += mark_delivered(db, uid, only_message_ids=[message_id])
    return out


async def notify_status(messages):
    """Tell each message's sender the new derived status (sent/delivered/read)."""
    for m in {m.id: m for m in messages}.values():
        await manager.send(m.sender_id, {
            "type": "message_status", "conversation_id": m.conversation_id,
            "message_id": m.id, "status": message_status(m)})
