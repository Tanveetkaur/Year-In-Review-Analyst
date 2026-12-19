import type { Config } from "tailwindcss";
import forms from "@tailwindcss/forms";

/** Every color is a CSS variable (RGB channels) defined per theme in app/globals.css. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: v("canvas"),
        surface: { 1: v("surface-1"), 2: v("surface-2"), 3: v("surface-3") },
        border: { DEFAULT: v("border"), strong: v("border-strong") },
        fg: { DEFAULT: v("text"), muted: v("text-muted") },
        accent: { DEFAULT: v("accent"), strong: v("accent-strong"), on: v("on-accent"), soft: v("accent-soft") },
        indigo: { DEFAULT: v("indigo"), soft: v("indigo-soft") },
        warning: { DEFAULT: v("warning"), soft: v("warning-soft") },
        danger: { DEFAULT: v("danger"), soft: v("danger-soft") },
        info: { DEFAULT: v("info"), soft: v("info-soft") },
        focus: v("focus"),
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        "display-lg": ["2.5rem", { lineHeight: "3rem", letterSpacing: "-0.02em", fontWeight: "800" }],
        "display-md": ["2rem", { lineHeight: "2.5rem", letterSpacing: "-0.015em", fontWeight: "800" }],
        h2: ["1.5rem", { lineHeight: "2rem", letterSpacing: "-0.01em", fontWeight: "700" }],
        h3: ["1.125rem", { lineHeight: "1.625rem", fontWeight: "700" }],
        body: ["0.9375rem", { lineHeight: "1.5rem" }],
        label: ["0.8125rem", { lineHeight: "1.25rem", fontWeight: "600" }],
        mono: ["0.75rem", { lineHeight: "1rem" }],
      },
      borderRadius: { control: "10px", card: "14px", panel: "20px" },
      boxShadow: {
        raised: "inset 0 1px 0 rgb(255 255 255 / var(--highlight)), 0 8px 24px -12px rgb(0 0 0 / var(--shadow))",
        flat: "inset 0 1px 0 rgb(255 255 255 / var(--highlight))",
      },
      transitionDuration: { state: "120ms", enter: "240ms" },
      transitionTimingFunction: { enter: "cubic-bezier(0.2, 0, 0, 1)" },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: {
        "fade-up": "fade-up 240ms cubic-bezier(0.2, 0, 0, 1) both",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [forms({ strategy: "class" })],
};

export default config;
