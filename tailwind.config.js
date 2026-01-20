/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/renderer/**/*.{html,tsx,ts}'],
  theme: {
    extend: {
      // Font family
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        pixel: ['"Press Start 2P"', 'monospace'],
      },
      // Color tokens (semantic)
      colors: {
        // Canvas & Surface layers
        canvas: {
          DEFAULT: '#0a0a0a',
        },
        surface: {
          DEFAULT: '#121212',
          100: '#1a1a1a',
          200: '#242424',
          300: '#2e2e2e',
        },
        // Primary accent (neon green)
        primary: {
          DEFAULT: '#39ff14',
          hover: '#32e612',
          dim: '#2db810',
          muted: 'rgba(57, 255, 20, 0.15)',
        },
        // Danger state
        danger: {
          DEFAULT: '#ef4444',
          hover: '#dc2626',
          muted: 'rgba(239, 68, 68, 0.15)',
        },
        // Foreground text
        foreground: {
          DEFAULT: '#f5f5f5',
          muted: '#a1a1a1',
          dim: '#6b6b6b',
        },
      },
      // Border radius tokens
      borderRadius: {
        'card': '1rem',
        'pill': '9999px',
        'btn': '0.75rem',
      },
      // Box shadow tokens
      boxShadow: {
        'card': '0 4px 24px rgba(0, 0, 0, 0.4)',
        'card-hover': '0 8px 32px rgba(0, 0, 0, 0.5)',
        'glow-primary': '0 0 20px rgba(57, 255, 20, 0.3)',
      },
    }
  },
  plugins: []
}
