export interface AgentMeta {
  agent_key: string;
  display_name: string;
  strategy_label: string;
  accent: string;
  order_index: number;
}

export interface PublicConfig {
  rounds: number;
  agents: AgentMeta[];
}

export interface DebateTurn {
  turn_index: number;
  agent_key: string;
  display_name: string;
  strategy_label: string;
  accent: string;
  round: number;
  content: string;
  streaming: boolean;
}

export interface ChatItem {
  id: string;
  role: "user" | "final";
  content: string;
  topic?: string | null;
  // For a final reply, the deliberation that produced it.
  turns?: DebateTurn[];
}

export type AccentKey = "cass" | "lior" | "vex" | "counselor";
