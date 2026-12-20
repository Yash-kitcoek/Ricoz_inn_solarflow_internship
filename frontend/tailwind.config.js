module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#092B50',
        'navy-deep': '#061D38',
        solar: '#2878D0',
        amber: '#FFB900',
        ok: '#1E9E5A',
        bad: '#E04F5F',
        canvas: '#F3F7FC',
      },
      // Expo-out easing gives the soft "settle" feel used for entrances.
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'none' } },
        progress: { from: { width: '0%' }, to: { width: '85%' } },
      },
      animation: {
        rise: 'rise .55s cubic-bezier(.16,1,.3,1) both',
        progress: 'progress 2.5s cubic-bezier(.16,1,.3,1) forwards',
      },
      boxShadow: {
        card: '0 1px 2px rgba(9, 43, 80, 0.04), 0 6px 18px rgba(9, 43, 80, 0.05)',
        'card-hover': '0 4px 12px rgba(9, 43, 80, 0.08), 0 10px 24px rgba(40, 120, 208, 0.08)',
      },
    },
  },
  plugins: [],
}
