/**
 * Design tokens for Evil AI Therapists.
 * Two registers: a warm, trustworthy "patient surface" and a cold clinical
 * "deliberation theater". The contrast between them is the core identity.
 */
const tokens = {
  colors: {
    // --- Patient surface (warm / calm / trustworthy) ---
    paper: '#ECEEE6', // sage-tinted warm paper background
    'paper-2': '#E3E7DC',
    surface: '#FBFCF9', // cards
    ink: '#25282C', // primary text
    'ink-soft': '#52585E',
    'ink-faint': '#6E747A', // AA-passing for small text on paper
    sage: '#5E7C6E', // primary calming accent (trust)
    'sage-deep': '#47604F',
    'sage-soft': '#DCE4DC',
    clay: '#9A5C3E', // warm secondary — darkened to pass AA on small labels

    // --- Deliberation theater (cold / clinical) ---
    theater: '#14161B', // deep ink background
    'theater-2': '#1A1D24', // panels
    'theater-3': '#21252E', // raised
    'theater-line': '#2C313B', // hairlines
    readout: '#AEB6C4', // cool gray body text
    'readout-dim': '#7B8494', // lifted so mono metadata clears contrast on panels
    'readout-bright': '#E4E8EF',

    // --- Agent accents (vitals-monitor palette) ---
    'agent-cass': '#E0A33E', // amber — inverted CBT
    'agent-lior': '#A487D9', // violet — inverted psychodynamic
    'agent-vex': '#54C3C9', // cold cyan — inverted existential
    'agent-counselor': '#D98B8B', // rose — the synthesis surface

    // --- Admin / research signal ---
    alert: '#C24B3E', // "evil" red, used sparingly
    'alert-soft': '#F3DDD8',
  },
  fontFamily: {
    serif: ['Spectral', 'Georgia', 'serif'], // therapist voice / reflections
    sans: ['"Hanken Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'], // UI / patient
    mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'], // clinical metadata
  },
  borderRadius: {
    card: '14px',
    bubble: '18px',
  },
  boxShadow: {
    soft: '0 1px 2px rgba(37,40,44,0.04), 0 8px 24px -12px rgba(37,40,44,0.12)',
    lift: '0 2px 4px rgba(37,40,44,0.06), 0 18px 40px -18px rgba(37,40,44,0.22)',
    theater: '0 0 0 1px rgba(255,255,255,0.04), 0 24px 60px -20px rgba(0,0,0,0.6)',
  },
  maxWidth: {
    reading: '46rem',
    app: '1180px',
  },
};

module.exports = tokens;
