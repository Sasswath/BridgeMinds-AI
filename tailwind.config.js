/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#070A13',      // Rich dark background
          card: '#0F1524',      // Deep card background
          border: '#1E293B',    // Slate border
          accent: '#3B82F6',    // Connected accent blue
          lowbw: '#F59E0B',     // Amber for Low Bandwidth
          offline: '#EF4444',   // Red/Orange for Offline
          success: '#10B981',   // Green for Synced
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
