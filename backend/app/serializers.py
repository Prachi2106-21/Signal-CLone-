from sqlalchemy.orm import Session

from .models import Contact, Conversation, Member, Message, User


def iso(dt):
    return dt.isoformat() + "Z" if dt else None


def user_out(u: User, online: bool = False):
    return {"id": u.id, "username": u.username, "display_name": u.display_name,
            "about": u.about, "avatar_color": u.avatar_color,
            "last_seen": iso(u.last_seen), "online": online}


def message_status(m: Message) -> str:
    """sent -> delivered (all recipients) -> read (all recipients)."""
    if not m.receipts:
        return "sent"
    if all(r.read_at for r in m.receipts):
        return "read"
    if all(r.delivered_at for r in m.receipts):
        return "delivered"
    return "sent"


def reactions_out(m: Message):
    return [{"user_id": r.user_id, "emoji": r.emoji} for r in m.reactions]


def message_out(m: Message):
    reply = None
    if m.reply_to:
        reply = {"id": m.reply_to.id, "body": m.reply_to.body[:120],
                 "sender_id": m.reply_to.sender_id}
    return {"id": m.id, "conversation_id": m.conversation_id,
            "sender_id": m.sender_id, "sender_name": m.sender.display_name,
            "body": m.body, "reply_to": reply,
            "created_at": iso(m.created_at), "status": message_status(m),
            "reactions": reactions_out(m)}


def conversation_out(db: Session, conv: Conversation, viewer: User, is_online):
    me = next(m for m in conv.members if m.user_id == viewer.id)
    last = (db.query(Message).filter(Message.conversation_id == conv.id)
            .order_by(Message.id.desc()).first())
    unread = (db.query(Message).filter(
        Message.conversation_id == conv.id,
        Message.id > (me.last_read_message_id or 0),
        Message.sender_id != viewer.id).count())
    members = [{**user_out(m.user, is_online(m.user_id)), "role": m.role}
               for m in conv.members]
    other = None
    title = conv.name
    if conv.type == "direct":
        other = next(m for m in members if m["id"] != viewer.id)
        title = other["display_name"]
    return {"id": conv.id, "type": conv.type, "title": title, "other_user": other,
            "members": members, "unread_count": unread,
            "last_message": message_out(last) if last else None,
            "updated_at": iso(conv.updated_at)}
