import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Core surfaces
        mm: {
          bg: "#0B0F1A",       // app background — deep navy-black
          surface: "#131826",   // card surface
          surface2: "#171D2E",  // slightly raised surface (hover/active)
          border: "#1E2536",
          text: "#E8EBF2",
          muted: "#8B93A7",
          faint: "#5B6478",
        },
        // Signature accent — muted brass/gold, not a generic neon
        brass: {
          DEFAULT: "#C9A227",
          soft: "#E4C866",
          dim: "#8A7220",
        },
        positive: "#35D0BA",
        negative: "#F1717A",
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      borderRadius: {
        card: "1.25rem",
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.02) inset, 0 8px 30px -12px rgba(0,0,0,0.6)",
        glow: "0 0 24px -4px rgba(201,162,39,0.35)",
      },
    },
  },
  plugins: [],
};
export default config;
