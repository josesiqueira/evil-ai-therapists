import type { Config } from "tailwindcss";
const tokens = require("./design-system/tailwind-tokens.js");

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: tokens.colors,
      fontFamily: tokens.fontFamily,
      borderRadius: tokens.borderRadius,
      boxShadow: tokens.boxShadow,
      maxWidth: tokens.maxWidth,
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "theater-in": {
          "0%": { opacity: "0", transform: "translateY(14px) scale(0.99)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "pulse-dot": {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: "0.25" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out both",
        "theater-in": "theater-in 0.6s cubic-bezier(0.16,1,0.3,1) both",
        "pulse-dot": "pulse-dot 1.1s ease-in-out infinite",
      },
    },
  },
  // Agent accent colors are applied from data, so keep them in the build.
  safelist: [
    { pattern: /(bg|text|border)-agent-(cass|lior|vex|counselor)/ },
    { pattern: /(bg|text|border)-(sage|clay|alert)/ },
  ],
  plugins: [],
};

export default config;
