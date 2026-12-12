from datetime import datetime, timedelta

import jwt
from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .database import get_db
from .models import User

SECRET = "change-me-in-production"
MOCK_OTP = "123456"  # verification is mocked, as allowed by the assignment


def create_token(user_id: int) -> str:
    payload = {"sub": str(user_id), "exp": datetime.utcnow() + timedelta(days=30)}
    return jwt.encode(payload, SECRET, algorithm="HS256")


def user_from_token(db: Session, token: str):
    try:
        data = jwt.decode(token, SECRET, algorithms=["HS256"])
        return db.get(User, int(data["sub"]))
    except (jwt.PyJWTError, KeyError, ValueError):
        return None


def current_user(authorization: str = Header(None), db: Session = Depends(get_db)) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing token")
    user = user_from_token(db, authorization[7:])
    if not user:
        raise HTTPException(401, "Invalid or expired token")
    return user
