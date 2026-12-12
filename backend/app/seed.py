"""Run:  python -m app.seed   (wipes and re-creates demo data)"""
from datetime import datetime, timedelta

from .database import Base, SessionLocal, engine
from .models import (Contact, Conversation, Member, Message, Receipt, User)

USERS = [  # username, display name, colour, about
    ("demo", "Demo User", "#5951C8", "Speak Freely"),
    ("aarav", "Aarav Sharma", "#C53D8B", "Busy"),
    ("simran", "Simran Kaur", "#1C7B8A", "At the gym"),
    ("harpreet", "Harpreet Singh", "#B5471B", "Available"),
    ("neha", "Neha Verma", "#3A7D44", "Hey there! I am using Signal."),
    ("rohan", "Rohan Gupta", "#B7791F", "Coding..."),
]

DIRECT = {  # other user -> [(sender, text, minutes_ago)], last N from them unread
    "aarav": [("aarav", "Did you finish the assignment?", 190),
              ("demo", "Almost! Just the README left", 185),
              ("aarav", "Nice. Send me the repo link when it's up", 180)],
    "simran": [("demo", "Gym at 6?", 600), ("simran", "Yes! See you there", 590),
               ("simran", "Bring your water bottle", 20), ("simran", "Also the yoga mat", 19)],
    "harpreet": [("harpreet", "Interview tips?", 1500),
                 ("demo", "Know your code line by line", 1490)],
}
GROUP = ("Weekend Trip", ["aarav", "simran", "neha"], [
    ("neha", "Chandigarh or Kasauli?", 300), ("aarav", "Kasauli!", 295),
    ("simran", "I'm in", 290), ("demo", "Booking the cab tonight", 280),
    ("neha", "Leave at 7am?", 15)])


def run():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    now = datetime.utcnow()
    users = {}
    for i, (un, name, color, about) in enumerate(USERS):
        u = User(username=un, display_name=name, avatar_color=color, about=about,
                 last_seen=now - timedelta(minutes=7 * i))
        db.add(u)
        users[un] = u
    db.flush()
    demo = users["demo"]
    for un, u in users.items():
        if un != "demo":
            db.add(Contact(owner_id=demo.id, contact_id=u.id))

    def add_messages(conv, items):
        members = {m.user_id: m for m in conv.members}
        last = None
        for sender, text, mins in items:
            sender_u = users[sender]
            ts = now - timedelta(minutes=mins)
            msg = Message(conversation_id=conv.id, sender_id=sender_u.id,
                          body=text, created_at=ts)
            msg.receipts = []
            for uid, mem in members.items():
                if uid == sender_u.id:
                    continue
                # messages older than 60 min are read; newer ones from others stay unread
                read = mins > 60 or uid != demo.id
                msg.receipts.append(Receipt(user_id=uid, delivered_at=ts,
                                            read_at=ts if read else None))
            db.add(msg)
            db.flush()
            if sender_u.id == demo.id or mins > 60:
                for mem in members.values():
                    if mem.user_id == demo.id or mem.user_id == sender_u.id:
                        mem.last_read_message_id = max(mem.last_read_message_id or 0, msg.id)
            last = ts
        conv.updated_at = last

    for other, items in DIRECT.items():
        c = Conversation(type="direct", created_by=demo.id)
        c.members = [Member(user_id=demo.id), Member(user_id=users[other].id)]
        db.add(c)
        db.flush()
        add_messages(c, items)

    name, members, items = GROUP
    g = Conversation(type="group", name=name, created_by=demo.id)
    g.members = [Member(user_id=demo.id, role="admin")] + \
                [Member(user_id=users[m].id) for m in members]
    db.add(g)
    db.flush()
    add_messages(g, items)
    db.commit()
    db.close()
    print("Seeded. Log in as 'demo' (or aarav, simran, ...) with OTP 123456")


if __name__ == "__main__":
    run()
