import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Charcoal / near-black — sidebar & deep surfaces
        charcoal: {
          950: "#0b0d10",
          900: "#121519",
          850: "#171b21",
          800: "#1d222a",
          700: "#272d37",
          600: "#374050",
        },
        // Warm ivory — content backgrounds
        ivory: {
          50: "#fdfcfa",
          100: "#faf8f4",
          200: "#f3efe7",
          300: "#e9e3d6",
        },
        // Deep navy — primary accent
        navy: {
          50: "#eef1f6",
          100: "#d4dbe8",
          200: "#a6b4cd",
          300: "#6f82a4",
          400: "#48597a",
          500: "#2e3d59",
          600: "#1f2b42",
          700: "#162033",
          800: "#0f1726",
          900: "#0a0f1a",
        },
        // Champagne / gold — refined accent
        champagne: {
          50: "#fbf7ef",
          100: "#f4ead2",
          200: "#e9d4a3",
          300: "#dcbb72",
          400: "#cfa44c",
          500: "#bd8f38",
          600: "#a0762d",
          700: "#7e5c27",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(16, 23, 38, 0.04), 0 1px 3px rgba(16, 23, 38, 0.06)",
        elevated:
          "0 4px 6px -1px rgba(16, 23, 38, 0.06), 0 10px 20px -4px rgba(16, 23, 38, 0.10)",
        drawer: "-8px 0 30px -8px rgba(10, 15, 26, 0.25)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-in-right": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.2s ease-out",
        "slide-in-right": "slide-in-right 0.25s cubic-bezier(0.16,1,0.3,1)",
        "scale-in": "scale-in 0.18s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
