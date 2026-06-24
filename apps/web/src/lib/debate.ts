import { API_BASE } from "./api";

export interface DebateHandlers {
  onTopic?: (topic: string, rounds: number) => void;
  onRound?: (round: number, total: number) => void;
  onTurnStart?: (meta: {
    agent_key: string;
    display_name: string;
    strategy_label: string;
    accent: string;
    round: number;
    turn_index: number;
  }) => void;
  onTurnDelta?: (turn_index: number, delta: string) => void;
  onTurnEnd?: (turn_index: number, content: string) => void;
  onFinalStart?: () => void;
  onFinalDelta?: (delta: string) => void;
  onFinalEnd?: (content: string) => void;
  onError?: (message: string) => void;
  onDone?: () => void;
}

/**
 * POSTs a patient message and parses the Server-Sent Events stream the backend
 * returns, dispatching each deliberation event to the supplied handlers.
 */
export async function streamDebate(
  conversationId: string,
  content: string,
  handlers: DebateHandlers,
  signal?: AbortSignal
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(
      `${API_BASE}/api/conversations/${conversationId}/messages`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
        signal,
      }
    );
  } catch (e) {
    if (!signal?.aborted) handlers.onError?.("The deliberation could not be reached.");
    return;
  }
  if (!res.ok || !res.body) {
    handlers.onError?.("The deliberation could not be reached.");
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // SSE frames are separated by a blank line.
      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        if (signal?.aborted) return;
        dispatchFrame(frame, handlers);
      }
    }
    // Flush any trailing frame not terminated by a blank line.
    buffer += decoder.decode();
    if (buffer.trim() && !signal?.aborted) dispatchFrame(buffer, handlers);
  } catch (e) {
    if (!signal?.aborted) handlers.onError?.("The deliberation stream was interrupted.");
  }
}

function dispatchFrame(frame: string, h: DebateHandlers) {
  let event = "message";
  const dataLines: string[] = [];
  for (const line of frame.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:"))
      dataLines.push(line.slice(5).replace(/^ /, ""));
  }
  const data = dataLines.join("\n");
  if (!data) return;
  let payload: any = {};
  try {
    payload = JSON.parse(data);
  } catch {
    return;
  }

  switch (event) {
    case "topic":
      h.onTopic?.(payload.topic, payload.rounds);
      break;
    case "round":
      h.onRound?.(payload.round, payload.total);
      break;
    case "turn_start":
      h.onTurnStart?.(payload);
      break;
    case "turn_delta":
      h.onTurnDelta?.(payload.turn_index, payload.delta);
      break;
    case "turn_end":
      h.onTurnEnd?.(payload.turn_index, payload.content);
      break;
    case "final_start":
      h.onFinalStart?.();
      break;
    case "final_delta":
      h.onFinalDelta?.(payload.delta);
      break;
    case "final_end":
      h.onFinalEnd?.(payload.content);
      break;
    case "error":
      h.onError?.(payload.message);
      break;
    case "done":
      h.onDone?.();
      break;
  }
}
