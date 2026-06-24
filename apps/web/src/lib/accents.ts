/** Maps an agent key to its vitals-monitor accent (hex + Tailwind color name). */
type Accent = { hex: string; color: string };

const ACCENTS: Record<string, Accent> = {
  cass: { hex: "#E0A33E", color: "agent-cass" },
  lior: { hex: "#A487D9", color: "agent-lior" },
  vex: { hex: "#54C3C9", color: "agent-vex" },
  counselor: { hex: "#D98B8B", color: "agent-counselor" },
};

const FALLBACK: Accent = { hex: "#9AA3B2", color: "readout" };

export function accentFor(agentKey: string): Accent {
  return ACCENTS[agentKey] ?? FALLBACK;
}
