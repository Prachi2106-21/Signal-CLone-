# Signal Clone: Frontend

Next.js 16 (App Router), TypeScript and Tailwind CSS v4 client for the Signal clone.

Full project documentation (architecture, database schema, API overview, assumptions) is in the [root README](../README.md).

## Run locally

```bash
npm install
npm run dev
```

Create `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

The backend must be running on that URL. Open http://localhost:3000.

## Structure

```
app/          One folder per screen (welcome, permissions, phone, otp, profile, chats, calls, stories, settings)
components/   ChatPane, ConversationList, NewChat, GroupInfo, BottomNav, ...
context/      AuthContext (session and login state)
lib/          API client, shared types, useSocket hook, presence helper
```

## Demo login

On the phone screen tap "Register without number", use the username `demo` and the OTP `123456`.