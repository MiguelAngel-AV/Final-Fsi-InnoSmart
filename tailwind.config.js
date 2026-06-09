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
          light: '#FAF8F5',  // Fondo crema claro
          card: '#FFFFFF',   // Fondo de tarjetas blanco
          coral: '#FF6B57',  // Naranja coral
          coralDark: '#E05340',
          dark: '#1E293B',   // Gris oscuro para textos principales
          muted: '#64748B',  // Gris secundario
          border: '#E2E8F0', // Gris claro para bordes
          success: '#10B981',// Verde
          warning: '#F59E0B',// Amarillo/Naranja
          info: '#3B82F6',   // Azul
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
