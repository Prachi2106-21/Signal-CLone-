# Signal Clone

A functional clone of the Signal messenger: mocked onboarding, contacts, one-to-one and group chats, and real-time messaging.

**Live demo:** https://signal-c-lone.vercel.app
**Backend API:** https://signal-clone-wfbe.onrender.com (docs at `/docs`)

**Demo login:** on the phone screen tap **Register without number**, use the username `demo` and the OTP `123456`.

> The backend runs on a free Render instance. If it has been idle it sleeps, so the first request can take up to a minute. Demo data is re-seeded on every restart.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, lucide-react |
| Backend | Python, FastAPI, SQLAlchemy 2, PyJWT |
| Database | SQLite (WAL mode) |
| Real-time | FastAPI WebSocket |
| Hosting | Vercel (frontend), Render (backend) |

## Setup

Requirements: Python 3.10+ and a Node.js version supported by Next.js 16.

Backend:

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python -m app.seed             # wipes the database and loads demo data
uvicorn app.main:app --reload --port 8000
```

Frontend (second terminal):

```bash
cd frontend
npm install
npm run dev
```

Create `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Open http://localhost:3000. API docs are at http://localhost:8000/docs.

**Demo accounts:** `demo`, `aarav`, `simran`, `harpreet`, `neha`, `rohan`. The OTP is always `123456`. Use a private window to chat between two users. Any new username can also register; it starts with the username as its display name and can be changed on the profile screen.

## Features

- Onboarding: welcome, permissions, phone number or username, OTP, profile (name and avatar color)
- Login, logout and session persistence (JWT)
- Conversation list sorted by recent activity, with last-message preview, unread badge and title search
- Add contacts by username or phone number
- Real-time one-to-one and group messaging with persisted history
- Sent, delivered and read ticks; typing indicator
- Online status and last seen in the chat header
- "Sending" clock until the server confirms a message
- In-app popup for messages from other chats
- Date separators, contact search, `Esc` to close a chat
- Simulated end-to-end encryption notice
- Reply to a message (quoted reply)
- Emoji reactions, one per user per message, updated live for everyone in the chat
- Create groups, view members, admin add and remove (members can leave)
- Bottom navigation; Calls, Stories and Settings placeholders ("Coming Soon")
- Dark theme and a responsive layout (list and chat are separate screens on mobile)

### Not yet implemented

- Disappearing messages (the `expires_at` column is reserved for it)
- Attachments, light theme and further keyboard shortcuts
- Real SMS verification and end-to-end encryption (mocked, as allowed by the assignment)

## Architecture

```
Next.js client ── REST (Bearer token) ──> FastAPI routers ──┐
      │                                                     ├─> services ──> SQLite
      └──────── WebSocket /ws?token= ───> socket router ────┘
```

```
backend/app/
  models.py        SQLAlchemy schema
  schemas.py       Request validation (Pydantic)
  services.py      Messaging logic shared by REST and WebSocket
  serializers.py   Database rows to JSON (derives message status, unread count)
  ws.py            ConnectionManager: user id -> open sockets
  seed.py          Demo users, chats and messages
  routers/         auth, contacts, conversations, messages, socket, ws_events
frontend/
  app/             One folder per screen
  components/      ChatPane, ConversationList, NewChat, GroupInfo, BottomNav, ...
  context/         AuthContext (session)
  lib/             API client, shared types, useSocket hook, presence helper
```

**Sending a message:** the chat pane sends a `message` event over the socket. The server checks membership, saves the message with one receipt per recipient, pushes `message_new` to the sender and online recipients, marks those deliveries, and sends `message_status` to the sender.

**Reactions:** a reaction is a REST call. The server toggles or replaces the user's reaction, then pushes a `reaction` event with the full reaction list to every member of the conversation.

**Reconnects:** the socket retries every 2 seconds, then the client reloads the chat list and open history. Messages sent while a user was offline are marked delivered when they connect.

## Database schema

| Table | Columns |
|---|---|
| `users` | id, username (unique), display_name, about, avatar_color, last_seen, created_at |
| `contacts` | id, owner_id → users, contact_id → users, created_at; unique (owner_id, contact_id) |
| `conversations` | id, type (`direct`/`group`), name, created_by → users, created_at, updated_at |
| `conversation_members` | id, conversation_id → conversations, user_id → users, role (`admin`/`member`), joined_at, last_read_message_id; unique (conversation_id, user_id) |
| `messages` | id, conversation_id → conversations, sender_id → users, body, reply_to_id → messages, created_at, expires_at (reserved) |
| `message_receipts` | id, message_id → messages, user_id → users, delivered_at, read_at; unique (message_id, user_id) |
| `reactions` | id, message_id → messages, user_id → users, emoji, created_at; unique (message_id, user_id) |

Design decisions:

- **Direct and group chats share one model**, so messaging code is written once.
- **Message status is derived** from receipts: `delivered` or `read` only when every recipient has reached that state.
- **Unread count is calculated** from `last_read_message_id`, so there is no counter to keep in sync.
- **Contacts are one-directional**, like an address book.
- **One reaction per user per message** is enforced by a unique constraint; sending the same emoji again removes it.

## API overview

All endpoints except `/auth/verify` and `/health` need `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/verify` | Register or log in (mock OTP) |
| GET, PATCH | `/auth/me` | Read or update profile |
| GET, POST | `/contacts` | List or add contacts |
| GET | `/users/search?q=` | Find users |
| GET | `/conversations?q=` | List conversations |
| GET | `/conversations/{id}` | One conversation |
| POST | `/conversations/direct` | Open a direct chat |
| POST | `/conversations/group` | Create a group |
| POST | `/conversations/{id}/members` | Add member (admin) |
| DELETE | `/conversations/{id}/members/{user_id}` | Remove member (admin) or leave |
| GET, POST | `/conversations/{id}/messages` | History (`before_id`, `limit`) or send |
| POST | `/conversations/{id}/messages/{message_id}/reaction` | Add, change or remove a reaction |
| POST | `/conversations/{id}/read` | Mark as read |
| GET | `/health` | Health check |

### WebSocket `/ws?token=<jwt>`

- Client to server: `message` (optional `reply_to_id`), `typing`, `read`
- Server to client: `message_new`, `message_ack`, `message_status`, `typing`, `presence`, `reaction`, `error`

## Deployment

- **Backend (Render):** root directory `backend`, build `pip install -r requirements.txt`, start `python -m app.seed; uvicorn app.main:app --host 0.0.0.0 --port $PORT`, environment variable `PYTHON_VERSION=3.12.7`.
- **Frontend (Vercel):** root directory `frontend`, environment variable `NEXT_PUBLIC_API_URL` set to the Render URL (no trailing slash). The WebSocket URL is derived from it (`https` becomes `wss`).

## Assumptions and limitations

- Phone verification is mocked with a fixed OTP, so anyone can sign in as any username. This is for demo only.
- Encryption is not implemented; the assignment allows it to be mocked.
- The token signing key is hardcoded in `auth.py` and should move to an environment variable for real use.
- Open connections are held in memory, so the backend must run as a single process.
- On free hosting the SQLite file is reset on restart; the seed script then restores the demo data, and accounts created by visitors are lost.
- The UI follows Signal's Android dark theme from reference screenshots; colors are approximated and the welcome illustration is original placeholder artwork.