from datetime import datetime

from sqlalchemy import (Column, DateTime, ForeignKey, Integer, String, Text,
                        UniqueConstraint)
from sqlalchemy.orm import relationship

from .database import Base


def utcnow():
    return datetime.utcnow()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    username = Column(String(32), unique=True, nullable=False, index=True)
    display_name = Column(String(64), nullable=False)
    about = Column(String(140), default="Speak Freely")
    avatar_color = Column(String(16), default="#5951C8")
    last_seen = Column(DateTime, default=utcnow)
    created_at = Column(DateTime, default=utcnow)


class Contact(Base):
    """A directed edge: `owner` saved `contact` in their address book."""
    __tablename__ = "contacts"
    __table_args__ = (UniqueConstraint("owner_id", "contact_id"),)
    id = Column(Integer, primary_key=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    contact_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=utcnow)
    contact = relationship("User", foreign_keys=[contact_id])


class Conversation(Base):
    __tablename__ = "conversations"
    id = Column(Integer, primary_key=True)
    type = Column(String(10), nullable=False)  # "direct" | "group"
    name = Column(String(64))                  # only for groups
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, index=True)  # last activity
    members = relationship("Member", back_populates="conversation",
                           cascade="all, delete-orphan")


class Member(Base):
    __tablename__ = "conversation_members"
    __table_args__ = (UniqueConstraint("conversation_id", "user_id"),)
    id = Column(Integer, primary_key=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    role = Column(String(10), default="member")  # "admin" | "member"
    joined_at = Column(DateTime, default=utcnow)
    # unread count = messages in this conversation with id > this value
    last_read_message_id = Column(Integer, default=0)
    conversation = relationship("Conversation", back_populates="members")
    user = relationship("User")


class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    body = Column(Text, nullable=False)
    reply_to_id = Column(Integer, ForeignKey("messages.id"))
    created_at = Column(DateTime, default=utcnow, index=True)
    expires_at = Column(DateTime)  # reserved for disappearing messages
    sender = relationship("User")
    reply_to = relationship("Message", remote_side=[id])
    receipts = relationship("Receipt", back_populates="message",
                            cascade="all, delete-orphan")
    reactions = relationship("Reaction", back_populates="message",
                             cascade="all, delete-orphan")


class Receipt(Base):
    """One row per (message, recipient). Status is derived from these rows."""
    __tablename__ = "message_receipts"
    __table_args__ = (UniqueConstraint("message_id", "user_id"),)
    id = Column(Integer, primary_key=True)
    message_id = Column(Integer, ForeignKey("messages.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    delivered_at = Column(DateTime)
    read_at = Column(DateTime)
    message = relationship("Message", back_populates="receipts")


class Reaction(Base):
    """At most one emoji per user per message (like Signal)."""
    __tablename__ = "reactions"
    __table_args__ = (UniqueConstraint("message_id", "user_id"),)
    id = Column(Integer, primary_key=True)
    message_id = Column(Integer, ForeignKey("messages.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    emoji = Column(String(8), nullable=False)
    created_at = Column(DateTime, default=utcnow)
    message = relationship("Message", back_populates="reactions")
