/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1C2230",
        paper: "#FAF8F3",
        line: "#E6E1D6",
        muted: "#8B8578",
        gold: "#FFC93C",
        ember: "#E8641C",
        ok: "#2F7A4D",
      },
      fontFamily: {
        display: ["Barlow Condensed", "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
