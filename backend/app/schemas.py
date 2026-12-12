from typing import List, Optional

from pydantic import BaseModel, Field


class VerifyIn(BaseModel):
    username: str = Field(min_length=3, max_length=32)
    otp: str
    display_name: Optional[str] = Field(default=None, max_length=64)


class ProfileUpdate(BaseModel):
    display_name: Optional[str] = Field(default=None, max_length=64)
    about: Optional[str] = Field(default=None, max_length=140)
    avatar_color: Optional[str] = None


class ContactIn(BaseModel):
    username: str


class DirectIn(BaseModel):
    user_id: int


class GroupIn(BaseModel):
    name: str = Field(min_length=1, max_length=64)
    member_ids: List[int]


class MemberIn(BaseModel):
    user_id: int


class MessageIn(BaseModel):
    body: str = Field(min_length=1, max_length=4000)
    reply_to_id: Optional[int] = None


class ReactionIn(BaseModel):
    emoji: str = Field(max_length=8)
