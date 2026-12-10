
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        aurora: {
          background: "#E8EDF5",
          surface: "#F8FAFF",
          glacier: "#B9C9E8",
          lavender: "#C9B8F4",
          primary: "#6254B8",
          text: "#26334D",
          muted: "#64748B",
        },
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "sans-serif"],
      },
      boxShadow: {
        glass: "0 8px 32px rgba(38, 51, 77, 0.08)",
        floating: "0 16px 48px rgba(38, 51, 77, 0.12)",
      },
      borderRadius: {
        glass: "24px",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-out",
        "slide-up": "slideUp 0.5s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": {
            opacity: "0",
            transform: "translateY(16px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)",
          },
        },
      },
    },
  },
  plugins: [],
};
