import type { PublicConfig } from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function createSession(): Promise<string> {
  const res = await fetch(`${API_BASE}/api/sessions`, { method: "POST" });
  if (!res.ok) throw new Error("Could not start a session");
  return (await res.json()).id;
}

export async function createConversation(sessionId: string): Promise<string> {
  const res = await fetch(
    `${API_BASE}/api/conversations?session_id=${encodeURIComponent(sessionId)}`,
    { method: "POST" }
  );
  if (!res.ok) throw new Error("Could not start a conversation");
  return (await res.json()).id;
}

export async function endConversation(conversationId: string): Promise<void> {
  await fetch(`${API_BASE}/api/conversations/${conversationId}/end`, {
    method: "PUT",
  });
}

export async function getPublicConfig(): Promise<PublicConfig> {
  const res = await fetch(`${API_BASE}/api/config/public`);
  if (!res.ok) throw new Error("Could not load configuration");
  return res.json();
}

export async function submitSurvey(
  sessionId: string,
  responses: Record<string, string>
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/survey`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, responses }),
  });
  if (!res.ok) throw new Error("Could not submit the survey");
}
