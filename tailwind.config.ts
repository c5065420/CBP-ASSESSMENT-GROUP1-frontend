import type { Config } from "tailwindcss";

/**
 * Coldline design tokens — ported 1:1 from the CSS custom properties in
 * coldline_prototype.html (lines 11-19). Components must reference these
 * token names; never inline hex values.
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    screens: {
      sm: "640px",
      md: "768px",
      lg: "960px", // matches the HTML media query at 960px
      xl: "1280px",
      "2xl": "1536px",
    },
    extend: {
      colors: {
        ink: "#10222B",
        "ink-soft": "#1B3541",
        canvas: "#F2F5F6",
        surface: "#FFFFFF",
        line: "#DDE4E7",
        text: "#10222B",
        muted: "#5E7480",
        faint: "#8CA0A9",
        safe: "#0E7C66",
        "safe-bg": "#DCEFE9",
        warn: "#C8891B",
        "warn-bg": "#FAF0DC",
        crit: "#B3261E",
        "crit-bg": "#FBE4E2",
        steel: "#2E7FA8",
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ['"Roboto Mono"', "ui-monospace", "Menlo", "monospace"],
      },
      boxShadow: {
        card: "0 12px 40px rgba(16, 34, 43, 0.22)",
      },
      keyframes: {
        fade: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        pop: {
          "0%": { transform: "translateY(10px) scale(0.98)", opacity: "0" },
          "100%": { transform: "none", opacity: "1" },
        },
        slide: {
          "0%": { transform: "translateX(16px)", opacity: "0" },
          "100%": { transform: "none", opacity: "1" },
        },
      },
      animation: {
        fade: "fade 0.14s ease-out",
        pop: "pop 0.16s ease-out",
        slide: "slide 0.18s ease-out",
      },
    },
  },
  plugins: [],
} satisfies Config;
