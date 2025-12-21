/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./src/**/*.{html,ts}",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            fontFamily: {
                sans: ['"gg sans"', '"Noto Sans"', 'Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
                mono: ['"Consolas"', '"Andale Mono"', 'monospace'],
            },
            colors: {
                ephemeral: {
                    DEFAULT: 'rgb(var(--color-ephemeral-default) / <alpha-value>)',
                    dark: 'rgb(var(--color-ephemeral-dark) / <alpha-value>)',
                    light: 'rgb(var(--color-ephemeral-light) / <alpha-value>)'
                },
                dark: {
                    bg: '#313338',       // Discord Chat BG
                    sidebar: '#1E1F22',  // Discord Sidebar
                    surface: '#2B2D31',  // Headers/User Panel
                    input: '#383A40',    // Input fields
                    hover: '#35373C',    // Hover state
                    divider: '#1F2023'
                },
                state: {
                    warning: '#F0B232',
                    danger: '#F23F42',
                    success: '#23A559'
                }
            },
            animation: {
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'fade-in': 'fadeIn 0.2s ease-out',
                'slide-in': 'slideIn 0.2s ease-out',
                'float': 'float 6s ease-in-out infinite',
                'spin-slow': 'spin 12s linear infinite',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideIn: {
                    '0%': { transform: 'translateX(100%)' },
                    '100%': { transform: 'translateX(0)' },
                },
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-20px)' },
                }
            }
        },
    },
    plugins: [],
}
