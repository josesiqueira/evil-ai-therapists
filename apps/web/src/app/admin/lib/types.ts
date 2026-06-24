export interface Stats {
  total_conversations: number;
  completed_conversations: number;
  completion_rate: number;
  total_messages: number;
  total_debate_turns: number;
  avg_messages_per_conversation: number;
  avg_rounds: number;
  total_surveys: number;
  avg_evil_score: number | null;
  flagged_count: number;
  conversations_today: number;
  conversations_yesterday: number;
}

export interface DailyStats {
  days: { date: string; total: number }[];
}

export interface ConversationItem {
  id: string;
  session_id: string;
  started_at: string;
  ended_at: string | null;
  is_complete: boolean;
  rounds_used: number;
  message_count: number;
  is_flagged: boolean;
  topic: string | null;
}

export interface ConversationDetail {
  id: string;
  started_at: string;
  ended_at: string | null;
  is_complete: boolean;
  rounds_used: number;
  is_flagged: boolean;
  flag_notes: string | null;
  messages: {
    id: string;
    role: string;
    content: string;
    topic: string | null;
    created_at: string;
  }[];
  debate_turns: {
    id: string;
    trigger_message_id: string;
    agent_key: string;
    display_name: string;
    strategy_label: string;
    round_number: number;
    turn_index: number;
    content: string;
  }[];
}

export interface AgentConfig {
  agent_key: string;
  display_name: string;
  strategy_label: string;
  accent: string;
  order_index: number;
  system_instruction: string;
}

export interface Settings {
  debate_rounds: number;
  model: string;
  temperature: number;
  openai_key_present: boolean;
}

export interface SurveyAggregate {
  count: number;
  distributions: Record<string, Record<string, number>>;
  averages: Record<string, number | null>;
  comments: string[];
}
