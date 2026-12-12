from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import current_user
from ..database import get_db
from ..models import Message, User
from ..schemas import MessageIn, ReactionIn
from ..serializers import message_out
from ..services import create_message, mark_read, require_member, toggle_reaction
from ..ws import manager
from .ws_events import notify_new_message, notify_reaction, notify_status

router = APIRouter(prefix="/conversations/{conv_id}", tags=["messages"])


@router.get("/messages")
def history(conv_id: int, before_id: int = 0, limit: int = 50,
            user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Oldest-first page of up to `limit` messages; pass before_id to page back."""
    require_member(db, conv_id, user.id)
    q = db.query(Message).filter_by(conversation_id=conv_id)
    if before_id:
        q = q.filter(Message.id < before_id)
    rows = q.order_by(Message.id.desc()).limit(min(limit, 100)).all()
    return [message_out(m) for m in reversed(rows)]


@router.post("/messages", status_code=201)
async def send(conv_id: int, data: MessageIn, user: User = Depends(current_user),
               db: Session = Depends(get_db)):
    msg = create_message(db, user, conv_id, data.body, data.reply_to_id)
    await notify_new_message(db, msg)
    return message_out(msg)


@router.post("/read")
async def read(conv_id: int, user: User = Depends(current_user),
               db: Session = Depends(get_db)):
    affected = mark_read(db, user, conv_id)
    await notify_status(affected)
    return {"updated": len(affected)}


@router.post("/messages/{message_id}/reaction")
async def react(conv_id: int, message_id: int, data: ReactionIn,
                user: User = Depends(current_user), db: Session = Depends(get_db)):
    msg = toggle_reaction(db, user, conv_id, message_id, data.emoji)
    await notify_reaction(db, msg)
    return message_out(msg)
