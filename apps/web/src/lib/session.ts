"use client";

const SESSION_KEY = "et_session_id";
const CONVO_KEY = "et_conversation_id";

export function saveIds(sessionId: string, conversationId: string) {
  sessionStorage.setItem(SESSION_KEY, sessionId);
  sessionStorage.setItem(CONVO_KEY, conversationId);
}

export function getSessionId(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(SESSION_KEY);
}

export function getConversationId(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(CONVO_KEY);
}

export function clearIds() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(CONVO_KEY);
}
