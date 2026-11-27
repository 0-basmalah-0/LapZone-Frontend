/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1D4ED8',
          hover: '#1E40AF',
          tint: '#EAF0FF',
        },
        navy: '#0B1B3F',
        accent: {
          DEFAULT: '#FFB224',
          text: '#8A4B08',
          tint: '#FFF4DB',
        },
        canvas: '#F4F6FB',
        ink: '#0B1B3F',
        muted: '#5B6678',
        secondary: '#475467',
        line: '#D6DCE8',
        success: {
          DEFAULT: '#05603A',
          tint: '#E7F6EC',
        },
        danger: {
          DEFAULT: '#B42318',
          tint: '#FEECEA',
        },
      },
      fontFamily: {
        head: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 12px rgba(11,27,63,.08), 0 2px 4px rgba(11,27,63,.06)',
        soft: '0 1px 2px rgba(11,27,63,.06), 0 1px 3px rgba(11,27,63,.08)',
      },
      maxWidth: {
        page: '80rem',
      },
    },
  },
  plugins: [],
};
