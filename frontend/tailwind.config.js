/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        canvas: "#09090B",
        surface: "#111114",
        elevated: "#18181C",
        kobra: {
          emerald: "#10B981",
          emeraldDeep: "#065F46",
          crimson: "#EF4444",
          crimsonDeep: "#991B1B",
          amber: "#F59E0B",
        },
      },
    },
  },
  plugins: [],
};
