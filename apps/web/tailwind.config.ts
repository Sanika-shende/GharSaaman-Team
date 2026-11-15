import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#B93D12', dark: '#8F2E0C', soft: '#FBEDE6' },
        ink: { DEFAULT: '#101828', 2: '#344054', 3: '#475467', 4: '#667085' },
        line: { DEFAULT: '#EAECF0', 2: '#D0D5DD' },
        canvas: '#F9FAFB',
        ok: '#067647',
        warn: '#B54708',
        bad: '#B42318',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'sans-serif'],
      },
      borderRadius: { xl: '12px', '2xl': '16px' },
    },
  },
  plugins: [],
} satisfies Config;
