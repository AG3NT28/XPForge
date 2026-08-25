/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bone: "#FFFAEF",
        parchment: {
          DEFAULT: "#F5EFE0",
          light: "#FAF6EC",
          dark: "#EADFC7",
          deep: "#D8CCB0",
        },
        ink: {
          DEFAULT: "#161310",
          soft: "#3A332A",
          faint: "#736859",
          muted: "#9E927F",
        },
        "border-tan": "#D9CDB3",
        sky: {
          cobalt: "#2E5DD6",
          pressed: "#1F47B0",
          light: "#648EF5",
        },
        pine: {
          moss: "#2F6E4F",
          dark: "#1D4A34",
          light: "#4B9972",
        },
        sunset: {
          DEFAULT: "#E2522E",
          vermillion: "#E2522E",
          dark: "#B83818",
          light: "#FA7957",
        },
        gold: {
          sand: "#E5A93C",
          bright: "#F7C948",
          dark: "#B37B19",
        },
        potion: {
          cyan: "#199FB1",
          purple: "#793EB3",
        },
      },
      fontFamily: {
        pixel: ["'Pixelify Sans'", "'Press Start 2P'", "monospace"],
        hud: ["'VT323'", "ui-monospace", "monospace"],
        display: ["'Pixelify Sans'", "'Space Grotesk'", "sans-serif"],
        body: ["'Space Grotesk'", "'Inter'", "sans-serif"],
        mono: ["'VT323'", "'IBM Plex Mono'", "monospace"],
      },
      boxShadow: {
        "retro-sm": "2px 2px 0 0 #161310",
        retro: "4px 4px 0 0 #161310",
        "retro-md": "5px 5px 0 0 #161310",
        "retro-lg": "6px 6px 0 0 #161310",
        "retro-xl": "8px 8px 0 0 #161310",
        "retro-bone": "4px 4px 0 0 #FFFAEF",
        "retro-cobalt": "4px 4px 0 0 #2E5DD6",
        "retro-sunset": "4px 4px 0 0 #E2522E",
        "retro-pine": "4px 4px 0 0 #2F6E4F",
      },
    },
  },
  plugins: [],
};
