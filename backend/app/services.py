"""Business logic shared by the REST routes and the WebSocket handler."""
from datetime import datetime

from fastapi import HTTPException
from sqlalchemy.orm import Session

from .models import Conversation, Member, Message, Reaction, Receipt, User


def require_member(db: Session, conv_id: int, user_id: int) -> Member:
    m = (db.query(Member)
         .filter_by(conversation_id=conv_id, user_id=user_id).first())
    if not m:
        raise HTTPException(403, "Not a member of this conversation")
    return m


def get_or_create_direct(db: Session, user: User, other_id: int) -> Conversation:
    if other_id == user.id or not db.get(User, other_id):
        raise HTTPException(400, "Invalid user")
    mine = db.query(Member.conversation_id).filter_by(user_id=user.id)
    existing = (db.query(Conversation)
                .join(Member, Member.conversation_id == Conversation.id)
                .filter(Conversation.type == "direct",
                        Conversation.id.in_(mine),
                        Member.user_id == other_id).first())
    if existing:
        return existing
    conv = Conversation(type="direct", created_by=user.id)
    conv.members = [Member(user_id=user.id), Member(user_id=other_id)]
    db.add(conv)
    db.commit()
    return conv


def create_message(db: Session, user: User, conv_id: int, body: str,
                   reply_to_id=None) -> Message:
    require_member(db, conv_id, user.id)
    conv = db.get(Conversation, conv_id)
    msg = Message(conversation_id=conv_id, sender_id=user.id,
                  body=body.strip(), reply_to_id=reply_to_id)
    msg.receipts = [Receipt(user_id=m.user_id)
                    for m in conv.members if m.user_id != user.id]
    conv.updated_at = datetime.utcnow()
    db.add(msg)
    db.flush()
    # the sender has obviously "read" their own message
    sender_member = next(m for m in conv.members if m.user_id == user.id)
    sender_member.last_read_message_id = msg.id
    db.commit()
    return msg


def mark_delivered(db: Session, user_id: int, only_message_ids=None):
    """Set delivered_at on pending receipts. Returns the affected messages."""
    q = db.query(Receipt).filter(Receipt.user_id == user_id,
                                 Receipt.delivered_at.is_(None))
    if only_message_ids is not None:
        q = q.filter(Receipt.message_id.in_(only_message_ids))
    receipts = q.all()
    now = datetime.utcnow()
    for r in receipts:
        r.delivered_at = now
    db.commit()
    return [r.message for r in receipts]


def mark_read(db: Session, user: User, conv_id: int):
    """Mark everything in the conversation as read. Returns affected messages."""
    member = require_member(db, conv_id, user.id)
    last = (db.query(Message).filter_by(conversation_id=conv_id)
            .order_by(Message.id.desc()).first())
    if last:
        member.last_read_message_id = last.id
    receipts = (db.query(Receipt).join(Message)
                .filter(Message.conversation_id == conv_id,
                        Receipt.user_id == user.id,
                        Receipt.read_at.is_(None)).all())
    now = datetime.utcnow()
    for r in receipts:
        r.read_at = now
        r.delivered_at = r.delivered_at or now
    db.commit()
    return [r.message for r in receipts]


ALLOWED_EMOJI = {"👍", "❤️", "😂", "😮", "😢", "🙏"}


def toggle_reaction(db: Session, user: User, conv_id: int, message_id: int,
                    emoji: str) -> Message:
    """Same emoji again removes it; a different emoji replaces the old one."""
    require_member(db, conv_id, user.id)
    if emoji not in ALLOWED_EMOJI:
        raise HTTPException(400, "Unsupported reaction")
    msg = db.get(Message, message_id)
    if not msg or msg.conversation_id != conv_id:
        raise HTTPException(404, "Message not found")
    existing = next((r for r in msg.reactions if r.user_id == user.id), None)
    if existing and existing.emoji == emoji:
        db.delete(existing)
    elif existing:
        existing.emoji = emoji
    else:
        db.add(Reaction(message_id=message_id, user_id=user.id, emoji=emoji))
    db.commit()
    db.refresh(msg)
    return msg
