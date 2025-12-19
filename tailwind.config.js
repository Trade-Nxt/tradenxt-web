/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0F172A',
          blue: '#2563EB',
          gold: '#F59E0B'
        },
        slate: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          700: '#334155',
          900: '#0F172A'
        },
        success: {
          50: '#D1FAE5',
          600: '#059669',
          700: '#065F46'
        },
        warning: {
          50: '#FEF3C7',
          600: '#D97706',
          700: '#92400E'
        },
        error: {
          50: '#FEE2E2',
          600: '#DC2626',
          700: '#991B1B'
        },
        info: {
          50: '#DBEAFE',
          600: '#0284C7',
          700: '#1E40AF'
        }
      },
      fontFamily: {
        sans: ['Inter var', 'system-ui', '-apple-system', 'sans-serif']
      },
      boxShadow: {
        'sm': '0 1px 2px rgba(0, 0, 0, 0.05)',
        'card': '0 2px 8px rgba(0, 0, 0, 0.06)',
        'hover': '0 4px 12px rgba(0, 0, 0, 0.08)'
      },
      transitionDuration: {
        '150': '150ms',
        '200': '200ms'
      }
    }
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
    require('tailwindcss-animate')
  ]
}