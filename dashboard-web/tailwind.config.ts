import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      borderRadius: {
        card: "1.25rem",
        pill: "9999px",
      },
      boxShadow: {
        soft: "0 4px 24px -4px rgba(61, 52, 41, 0.08)",
        lift: "0 8px 32px -8px rgba(61, 52, 41, 0.12)",
        glow: "0 0 40px -8px rgba(212, 165, 116, 0.35)",
      },
      colors: {
        forest: {
          deep: "#2D4739",
          mid: "#4A6B5A",
          light: "#6B8F7A",
        },
        sage: "#8BA888",
        moss: "#6B8069",
        cedar: "#8B6F47",
        amber: "#D4A574",
        terracotta: "#C4816A",
        cream: "#F7F0E8",
        sand: "#EDE4D8",
        bark: "#3D3429",
        sunset: "#E8A87C",
        pine: "#3E5C4B",
        "warm-white": "#FDFAF6",
        muted: "#7A7268",
        "on-surface": "#3D3429",
        "on-surface-variant": "#6B6359",
        success: "#6B8F7A",
        error: "#B85C4A",
        primary: "#2D4739",
        "on-primary": "#FDFAF6",
        secondary: "#C4816A",
        tertiary: "#4A6B5A",
        background: "#F7F0E8",
        "surface-container": "#EDE4D8",
        "surface-container-low": "#F3EBE2",
        "surface-container-high": "#E5DACE",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        body: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-ibm-plex)", "ui-monospace", "monospace"],
        "headline-lg": ["var(--font-fraunces)", "Georgia", "serif"],
        "title-md": ["var(--font-fraunces)", "Georgia", "serif"],
        "body-md": ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        "label-caps": ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        "data-sm": ["var(--font-ibm-plex)", "ui-monospace", "monospace"],
        "data-lg": ["var(--font-ibm-plex)", "ui-monospace", "monospace"],
      },
      fontSize: {
        "headline-lg": ["2.5rem", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
        "title-md": ["1.375rem", { lineHeight: "1.3", letterSpacing: "-0.01em" }],
        "body-md": ["1rem", { lineHeight: "1.6" }],
        "label-caps": ["0.6875rem", { lineHeight: "1.4", letterSpacing: "0.08em" }],
        "data-sm": ["0.8125rem", { lineHeight: "1.5" }],
        "data-lg": ["1.125rem", { lineHeight: "1.4" }],
      },
      spacing: {
        "margin-page": "2rem",
        gutter: "1.5rem",
        "stack-lg": "2rem",
        "stack-md": "1rem",
        "stack-sm": "0.5rem",
      },
      backgroundImage: {
        "forest-glow":
          "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(212, 165, 116, 0.18) 0%, transparent 60%)",
        "forest-floor":
          "radial-gradient(ellipse 100% 80% at 50% 100%, rgba(45, 71, 57, 0.06) 0%, transparent 50%)",
      },
    },
  },
  plugins: [],
};
export default config;
