"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL, tokenStore } from "./api";
import type { Message, MessageStatus } from "./types";

export type ServerEvent =
  | { type: "message_new"; message: Message }
  | { type: "message_status"; conversation_id: number; message_id: number; status: MessageStatus }
  | { type: "typing"; conversation_id: number; user_id: number; name: string; is_typing: boolean }
  | { type: "presence"; user_id: number; online: boolean; last_seen: string | null }
  | { type: "reaction"; conversation_id: number; message_id: number; reactions: { user_id: number; emoji: string }[] }
  | { type: "message_ack"; temp_id?: string; message_id: number }
  | { type: "error"; detail: string };

export function useSocket(enabled: boolean, onEvent: (e: ServerEvent) => void) {
  const socket = useRef<WebSocket | null>(null);
  const handler = useRef(onEvent);
  const [connected, setConnected] = useState(false);

  // Always call the latest handler without reconnecting the socket
  useEffect(() => {
    handler.current = onEvent;
  });

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let retry: ReturnType<typeof setTimeout>;

    function connect() {
      const url = `${API_URL.replace(/^http/, "ws")}/ws?token=${tokenStore.get()}`;
      const ws = new WebSocket(url);
      socket.current = ws;
      ws.onopen = () => setConnected(true);
      ws.onmessage = (e) => handler.current(JSON.parse(e.data));
      ws.onclose = (e) => {
        if (stopped) return;
        setConnected(false);
        if (e.code !== 4401) retry = setTimeout(connect, 2000); // auto reconnect
      };
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      socket.current?.close();
    };
  }, [enabled]);

  const send = useCallback((data: object) => {
    if (socket.current?.readyState !== WebSocket.OPEN) return false;
    socket.current.send(JSON.stringify(data));
    return true;
  }, []);

  return { send, connected };
}