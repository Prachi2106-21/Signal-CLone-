export interface User {
  id: number;
  username: string;
  display_name: string;
  about: string;
  avatar_color: string;
  last_seen: string | null;
  online: boolean;
}

export type MessageStatus = "sending" | "sent" | "delivered" | "read";

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_name: string;
  body: string;
  reply_to: { id: number; body: string; sender_id: number } | null;
  created_at: string;
  status: MessageStatus;
  reactions: { user_id: number; emoji: string }[];
}

export interface Member extends User {
  role: "admin" | "member";
}

export interface Conversation {
  id: number;
  type: "direct" | "group";
  title: string;
  other_user: Member | null;
  members: Member[];
  unread_count: number;
  last_message: Message | null;
  updated_at: string;
}