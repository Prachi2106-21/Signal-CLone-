from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import auth, contacts, conversations, messages, socket

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Signal Clone API")
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

for r in (auth.router, contacts.router, conversations.router,
          messages.router, socket.router):
    app.include_router(r)


@app.get("/health")
def health():
    return {"ok": True}
