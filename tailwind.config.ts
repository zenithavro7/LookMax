import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        ivory: {
          50: "#fbf8f1",
          100: "#f5efe1",
          200: "#ece2c9",
        },
        onyx: {
          900: "#0c0a08",
          800: "#14110d",
          700: "#1f1a14",
          600: "#2a231b",
        },
        gold: {
          300: "#e4c77a",
          400: "#d4b25f",
          500: "#b8954a",
          600: "#9a7a3a",
          700: "#7c612d",
        },
      },
      animation: {
        "fade-in": "fadeIn 250ms ease-out",
        "pulse-slow": "pulse 3s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
