
import type { Conversation, Message, User } from "./types";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const TOKEN_KEY = "signal_token";

export const tokenStore = {
  get: () =>
    typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const detail =
      typeof body.detail === "string" ? body.detail : "Something went wrong";
    throw new ApiError(res.status, detail);
  }
  return res.json() as Promise<T>;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) });

export const api = {
  verify: (username: string, otp: string, display_name?: string) =>
    post<{ token: string; is_new: boolean; user: User }>("/auth/verify", {
      username,
      otp,
      display_name,
    }),
  me: () => request<User>("/auth/me"),
  updateMe: (data: Partial<Pick<User, "display_name" | "about" | "avatar_color">>) =>
    request<User>("/auth/me", { method: "PATCH", body: JSON.stringify(data) }),

  contacts: () => request<User[]>("/contacts"),
  addContact: (username: string) => post<User>("/contacts", { username }),
  searchUsers: (q: string) =>
    request<User[]>(`/users/search?q=${encodeURIComponent(q)}`),

  conversations: (q = "") =>
    request<Conversation[]>(`/conversations?q=${encodeURIComponent(q)}`),
  openDirect: (user_id: number) =>
    post<Conversation>("/conversations/direct", { user_id }),
  createGroup: (name: string, member_ids: number[]) =>
    post<Conversation>("/conversations/group", { name, member_ids }),
  addMember: (convId: number, user_id: number) =>
    post<Conversation>(`/conversations/${convId}/members`, { user_id }),
  removeMember: (convId: number, userId: number) =>
    request<{ ok: boolean }>(`/conversations/${convId}/members/${userId}`, {
      method: "DELETE",
    }),

  messages: (convId: number, beforeId = 0) =>
    request<Message[]>(
      `/conversations/${convId}/messages?before_id=${beforeId}&limit=50`
    ),
  sendMessage: (convId: number, body: string, reply_to_id?: number) =>
    post<Message>(`/conversations/${convId}/messages`, { body, reply_to_id }),
  markRead: (convId: number) =>
    post<{ updated: number }>(`/conversations/${convId}/read`),
  react: (convId: number, messageId: number, emoji: string) =>
    post<Message>(`/conversations/${convId}/messages/${messageId}/reaction`, {
      emoji,
    }),
};