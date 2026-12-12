from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import current_user
from ..database import get_db
from ..models import Conversation, Member, User
from ..schemas import DirectIn, GroupIn, MemberIn
from ..serializers import conversation_out
from ..services import get_or_create_direct, require_member
from ..ws import manager

router = APIRouter(prefix="/conversations", tags=["conversations"])


def _out(db, conv, user):
    return conversation_out(db, conv, user, manager.is_online)


@router.get("")
def list_conversations(q: str = "", user: User = Depends(current_user),
                       db: Session = Depends(get_db)):
    """Sorted by most recent activity; `q` filters by title."""
    convs = (db.query(Conversation).join(Member)
             .filter(Member.user_id == user.id)
             .order_by(Conversation.updated_at.desc()).all())
    out = [_out(db, c, user) for c in convs]
    if q:
        out = [c for c in out if q.lower() in (c["title"] or "").lower()]
    return out


@router.post("/direct")
def open_direct(data: DirectIn, user: User = Depends(current_user),
                db: Session = Depends(get_db)):
    return _out(db, get_or_create_direct(db, user, data.user_id), user)


@router.post("/group", status_code=201)
def create_group(data: GroupIn, user: User = Depends(current_user),
                 db: Session = Depends(get_db)):
    ids = set(data.member_ids) - {user.id}
    if not ids:
        raise HTTPException(400, "Pick at least one member")
    found = {u.id for u in db.query(User).filter(User.id.in_(ids)).all()}
    if found != ids:
        raise HTTPException(400, "Unknown user in member list")
    conv = Conversation(type="group", name=data.name.strip(), created_by=user.id)
    conv.members = [Member(user_id=user.id, role="admin")] + \
                   [Member(user_id=i) for i in ids]
    db.add(conv)
    db.commit()
    return _out(db, conv, user)


@router.get("/{conv_id}")
def get_conversation(conv_id: int, user: User = Depends(current_user),
                     db: Session = Depends(get_db)):
    require_member(db, conv_id, user.id)
    return _out(db, db.get(Conversation, conv_id), user)


def _require_admin(db, conv_id, user):
    me = require_member(db, conv_id, user.id)
    conv = db.get(Conversation, conv_id)
    if conv.type != "group":
        raise HTTPException(400, "Not a group")
    if me.role != "admin":
        raise HTTPException(403, "Only admins can do this")
    return conv


@router.post("/{conv_id}/members")
def add_member(conv_id: int, data: MemberIn, user: User = Depends(current_user),
               db: Session = Depends(get_db)):
    conv = _require_admin(db, conv_id, user)
    if not db.get(User, data.user_id):
        raise HTTPException(404, "User not found")
    if any(m.user_id == data.user_id for m in conv.members):
        raise HTTPException(409, "Already a member")
    db.add(Member(conversation_id=conv_id, user_id=data.user_id))
    db.commit()
    db.refresh(conv)
    return _out(db, conv, user)


@router.delete("/{conv_id}/members/{user_id}")
def remove_member(conv_id: int, user_id: int, user: User = Depends(current_user),
                  db: Session = Depends(get_db)):
    """Admins can remove anyone; any member can remove themselves (leave)."""
    if user_id == user.id:
        require_member(db, conv_id, user.id)
        conv = db.get(Conversation, conv_id)
    else:
        conv = _require_admin(db, conv_id, user)
    target = next((m for m in conv.members if m.user_id == user_id), None)
    if not target:
        raise HTTPException(404, "Not a member")
    db.delete(target)
    db.commit()
    return {"ok": True}
