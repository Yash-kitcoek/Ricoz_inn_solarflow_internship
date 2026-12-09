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
      boxShadow: {
        card: '0 1px 2px rgba(9, 43, 80, 0.04), 0 6px 18px rgba(9, 43, 80, 0.05)',
        'card-hover': '0 4px 12px rgba(9, 43, 80, 0.08), 0 10px 24px rgba(40, 120, 208, 0.08)',
      },
    },
  },
  plugins: [],
}
