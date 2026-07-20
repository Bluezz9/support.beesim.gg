import type { Config } from "tailwindcss";

// Color tokens replicated 1:1 from the main BeeSim site (index.html tailwind.config).
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "bee-sky": "#70D6FF",
        "bee-red": "#ED2939",
        "bee-lime": "#A7FF83",
        "bee-yellow": "#D4E400",
        "bee-dark": "#1A1A1B",
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
