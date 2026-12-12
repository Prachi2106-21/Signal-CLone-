from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import current_user
from ..database import get_db
from ..models import Contact, User
from ..schemas import ContactIn
from ..serializers import user_out
from ..ws import manager

router = APIRouter(tags=["contacts"])


@router.get("/contacts")
def list_contacts(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = (db.query(Contact).filter_by(owner_id=user.id).all())
    out = [user_out(c.contact, manager.is_online(c.contact_id)) for c in rows]
    return sorted(out, key=lambda u: u["display_name"].lower())


@router.post("/contacts", status_code=201)
def add_contact(data: ContactIn, user: User = Depends(current_user),
                db: Session = Depends(get_db)):
    target = db.query(User).filter_by(username=data.username.strip().lower()).first()
    if not target:
        raise HTTPException(404, "No Signal account with that username")
    if target.id == user.id:
        raise HTTPException(400, "You cannot add yourself")
    if not db.query(Contact).filter_by(owner_id=user.id, contact_id=target.id).first():
        db.add(Contact(owner_id=user.id, contact_id=target.id))
        db.commit()
    return user_out(target, manager.is_online(target.id))


@router.get("/users/search")
def search_users(q: str, user: User = Depends(current_user),
                 db: Session = Depends(get_db)):
    like = f"%{q.strip().lower()}%"
    rows = (db.query(User).filter(User.id != user.id)
            .filter(User.username.like(like) | User.display_name.ilike(like))
            .limit(20).all())
    return [user_out(u, manager.is_online(u.id)) for u in rows]
