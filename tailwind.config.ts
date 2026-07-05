import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./config/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        base: "#12141A",
        card: "#1C2030",
        mint: "#A8E6CF",
        yellow: "#FFD93D",
        orange: "#FFA96A",
        lavender: "#C3B1E1",
        coral: "#FF8B8B",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      transitionDuration: {
        "400": "400ms",
      },
      animation: {
        "ghost-float": "ghost-float 3.5s ease-in-out infinite",
        "toast-drain": "toast-drain 6s linear forwards",
        "reveal-fade": "reveal-fade 0.3s ease forwards",
      },
      keyframes: {
        "ghost-float": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        "toast-drain": {
          from: { width: "100%" },
          to: { width: "0%" },
        },
        "reveal-fade": {
          from: { opacity: "0", transform: "translateY(-6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      boxShadow: {
        "glow-mint": "0 0 20px rgba(168, 230, 207, 0.35)",
        "glow-yellow": "0 0 20px rgba(255, 217, 61, 0.35)",
        "glow-orange": "0 0 20px rgba(255, 169, 106, 0.35)",
        "glow-lavender": "0 0 20px rgba(195, 177, 225, 0.35)",
        "glow-coral": "0 0 20px rgba(255, 139, 139, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
