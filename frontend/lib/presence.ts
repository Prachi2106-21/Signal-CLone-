export function presenceText(online: boolean, lastSeen: string | null) {
  if (online) return "Online";
  if (!lastSeen) return "Offline";
  const d = new Date(lastSeen);
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === new Date().toDateString()) {
    return `Last seen today at ${time}`;
  }
  const day = d.toLocaleDateString([], { day: "numeric", month: "short" });
  return `Last seen ${day} at ${time}`;
}