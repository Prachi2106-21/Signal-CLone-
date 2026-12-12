# Signal Clone: Backend (FastAPI + SQLite)

## Run
```bash
cd backend
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m app.seed                                    # demo users, chats, messages
uvicorn app.main:app --reload --port 8000
```
Docs: http://localhost:8000/docs . Login as `demo` (or `aarav`, `simran`, `harpreet`, `neha`, `rohan`) with OTP **123456**.

## Layout
- `app/models.py` : SQLAlchemy schema
- `app/services.py` : business logic (send, delivered, read), shared by REST + WebSocket
- `app/routers/` : `auth`, `contacts`, `conversations`, `messages`, `socket` (WebSocket), `ws_events` (push helpers)
- `app/ws.py` : ConnectionManager (user_id -> sockets)
- `app/serializers.py` : DB rows -> JSON (derives message status, unread count)

## Schema
users, contacts (owner_id -> contact_id), conversations (type: direct/group), conversation_members (role, last_read_message_id),
messages (reply_to_id, expires_at reserved), message_receipts (delivered_at, read_at per recipient).

Design choices:
- **Unread count** = messages with `id > last_read_message_id` from other senders, no counter column to keep in sync.
- **Message status is derived** from `message_receipts`: sent -> delivered (all recipients) -> read (all recipients). Works for groups too.

## REST (Bearer token)
| Method | Path | Purpose |
|---|---|---|
| POST | /auth/verify | register-or-login (mock OTP) |
| GET/PATCH | /auth/me | profile |
| GET/POST | /contacts, GET /users/search?q= | contacts |
| GET | /conversations?q= | list, sorted by activity, with unread + last message |
| POST | /conversations/direct, /conversations/group | create |
| POST/DELETE | /conversations/{id}/members[/{uid}] | admin add/remove (members may leave) |
| GET/POST | /conversations/{id}/messages | history (`before_id`, `limit`) / send |
| POST | /conversations/{id}/read | mark read |

## WebSocket: `ws://host/ws?token=<jwt>`
Client -> server: `{type:"message", conversation_id, body, temp_id, reply_to_id?}`, `{type:"typing", conversation_id, is_typing}`, `{type:"read", conversation_id}`
Server -> client: `message_ack`, `message_new`, `message_status {message_id,status}`, `typing`, `presence`, `error`.
