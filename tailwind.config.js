/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // 색상은 src/index.css 의 :root 토큰을 그대로 참조한다 (단일 출처)
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        stage: 'var(--bg-stage)',
        ink: {
          primary: 'var(--ink-primary)',
          secondary: 'var(--ink-secondary)',
          muted: 'var(--ink-muted)',
        },
        hairline: 'var(--border-hairline)',
        strong: 'var(--border-strong)',
        accent: {
          DEFAULT: 'var(--accent-primary)',
          subtle: 'var(--accent-subtle)',
        },
        danger: 'var(--semantic-danger)',
        warning: 'var(--semantic-warning)',
        success: 'var(--semantic-success)',
      },
      fontFamily: {
        ui: ['var(--font-ui)'],
        num: ['var(--font-num)'],
      },
    },
  },
  plugins: [],
}
