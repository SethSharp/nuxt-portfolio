/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],

  content: [
    "./app/components/**/*.{js,vue,ts}",
    "./app/layouts/**/*.vue",
    "./app/pages/**/*.vue",
    "./app/plugins/**/*.{js,ts}",
    "./app/app.vue",
    "./app/error.vue",
  ],

  theme: {
    extend: {
      keyframes: {
        typing: {
          '0%': { width: '0%' },
          '100%': { width: '100%' },
        },
        blinking: {
          '0%': { borderRightColor: 'transparent' },
          '50%': { borderRightColor: 'white' },
          '100%': { borderRightColor: 'transparent' },
        },
      },

      animation: {
        typing: 'typing 1s steps(30, end) forwards, blinking 1s infinite',
        reveal: 'typing 0.7s steps(50, end) forwards',
      },
    },
  },

  plugins: [],
}
