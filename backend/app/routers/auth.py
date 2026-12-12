from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import MOCK_OTP, create_token, current_user
from ..database import get_db
from ..models import User
from ..schemas import ProfileUpdate, VerifyIn
from ..serializers import user_out
from ..ws import manager

router = APIRouter(prefix="/auth", tags=["auth"])

COLORS = ["#5951C8", "#C53D8B", "#B5471B", "#1C7B8A", "#3A7D44", "#B7791F"]


@router.post("/verify")
def verify(data: VerifyIn, db: Session = Depends(get_db)):
    """Register-or-login. OTP is mocked: always 123456."""
    if data.otp != MOCK_OTP:
        raise HTTPException(400, "Wrong verification code")
    username = data.username.strip().lower()
    user = db.query(User).filter_by(username=username).first()
    is_new = user is None
    if is_new:
        if not data.display_name:
            raise HTTPException(422, "display_name is required for new accounts")
        user = User(username=username, display_name=data.display_name.strip(),
                    avatar_color=COLORS[len(username) % len(COLORS)])
        db.add(user)
        db.commit()
    return {"token": create_token(user.id), "is_new": is_new,
            "user": user_out(user, manager.is_online(user.id))}


@router.get("/me")
def me(user: User = Depends(current_user)):
    return user_out(user, True)


@router.patch("/me")
def update_me(data: ProfileUpdate, user: User = Depends(current_user),
              db: Session = Depends(get_db)):
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(user, field, value)
    db.commit()
    return user_out(user, True)
