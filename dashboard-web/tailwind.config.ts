import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      colors: {
        "primary": "#000000",
        "on-primary": "#ffffff",
        "secondary": "#974730", // Terracotta
        "tertiary": "#000000",
        "background": "#f9f9f9",
        "parchment-bg": "#F5F5F5",
        "ink-border": "#1A1A1A",
        "success-sage": "#6B7D6A",
        "error-rust": "#A64D3B",
        "data-muted": "#8C8C8C",
        "on-surface-variant": "#444748",
        "surface-container": "#eeeeee",
        "surface-container-low": "#f4f3f3",
        "surface-container-high": "#e8e8e8",
        "surface-container-lowest": "#ffffff",
      },
      fontFamily: {
        "body-md": ["var(--font-source-sans)", "sans-serif"],
        "data-sm": ["var(--font-jetbrains)", "monospace"],
        "data-lg": ["var(--font-jetbrains)", "monospace"],
        "title-md": ["var(--font-playfair)", "serif"],
        "headline-lg": ["var(--font-playfair)", "serif"],
        "label-caps": ["var(--font-jetbrains)", "monospace"],
      },
      spacing: {
        "margin-page": "48px",
        "gutter": "24px",
        "stack-lg": "32px",
        "stack-md": "16px",
        "stack-sm": "8px",
      },
    },
  },
  plugins: [],
};
export default config;

