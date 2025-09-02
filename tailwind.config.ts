import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                // Dark theme with red accents
                primary: {
                    black: '#000000',
                    white: '#ffffff',
                    gray: '#1a1a1a',
                    red: '#dc2626',
                },
                background: '#000000',
                foreground: '#ffffff',
            },
            fontFamily: {
                mono: ['IBM Plex Mono', 'monospace'],
                sans: ['Inter', 'sans-serif'],
            },
            animation: {
                'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'typewriter': 'typewriter 2s steps(40) 1s 1 normal both',
                'float': 'float 6s ease-in-out infinite',
                'glow': 'glow 2s ease-in-out infinite alternate',
                'slide-up': 'slideUp 0.6s ease-out',
                'fade-in': 'fadeIn 0.8s ease-out',
            },
            keyframes: {
                typewriter: {
                    'from': { width: '0' },
                    'to': { width: '100%' },
                },
                float: {
                    '0%, 100%': { transform: 'translateY(0px)' },
                    '50%': { transform: 'translateY(-20px)' },
                },
                glow: {
                    'from': { boxShadow: '0 0 20px rgba(59, 130, 246, 0.5)' },
                    'to': { boxShadow: '0 0 30px rgba(147, 51, 234, 0.8)' },
                },
                slideUp: {
                    'from': { opacity: '0', transform: 'translateY(30px)' },
                    'to': { opacity: '1', transform: 'translateY(0)' },
                },
                fadeIn: {
                    'from': { opacity: '0' },
                    'to': { opacity: '1' },
                },
            },
        },
    },
    plugins: [],
};
export default config;