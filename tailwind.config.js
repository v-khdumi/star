/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
    "./build/**/*.{js,html}",
    "./server/public/**/*.{js,html}"
  ],
  safelist: [    // Core layout classes
    'container', 'mx-auto', 'px-4', 'py-2', 'py-4', 'py-6', 'py-8',
    'flex', 'flex-col', 'flex-row', 'items-center', 'items-baseline', 'justify-center', 'justify-between',
    'grid', 'grid-cols-1', 'grid-cols-2', 'grid-cols-3', 'grid-cols-4',
    'w-full', 'h-full', 'min-h-screen', 'min-w-[140px]', 'shrink-0',
    
    // Typography
    'text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl',
    'font-normal', 'font-medium', 'font-semibold', 'font-bold',
    'text-gray-500', 'text-gray-600', 'text-gray-700', 'text-gray-800', 'text-gray-900',
    'text-white', 'text-primary-600', 'text-blue-600',
    
    // Background colors
    'bg-white', 'bg-gray-50', 'bg-gray-100', 'bg-gray-900',
    'bg-primary-600', 'bg-blue-600', 'bg-indigo-600',
    
    // Borders and shadows
    'border', 'border-gray-200', 'border-gray-300',
    'rounded', 'rounded-lg', 'rounded-xl',
    'shadow', 'shadow-sm', 'shadow-md', 'shadow-lg',
      // Spacing
    'p-2', 'p-4', 'p-6', 'px-2', 'px-4', 'px-6', 'py-2', 'py-4', 'py-6',
    'm-2', 'm-4', 'mx-2', 'mx-4', 'my-2', 'my-4',
    'mb-1', 'mb-2', 'mb-4', 'mb-6', 'mt-2', 'mt-4', 'mt-6',
    'gap-0.5', 'gap-1', 'gap-2', 'space-y-0.5', 'space-y-1', 'space-y-2',
    
    // Interactive states
    'hover:bg-gray-100', 'hover:text-blue-600', 'hover:shadow-md',
    'focus:outline-none', 'focus:ring-2', 'focus:ring-blue-500',
    'transition-all', 'duration-200', 'duration-300',
      // Responsive classes - individual patterns
    'sm:grid-cols-2', 'md:grid-cols-3', 'lg:grid-cols-4', 'xl:grid-cols-5',
    'sm:flex-row', 'md:flex-row', 'lg:flex-row',
    'sm:w-1/2', 'md:w-1/3', 'lg:w-1/4', 'xl:w-1/5',
    'sm:px-6', 'md:px-8', 'lg:px-12', 'xl:px-16',
    'sm:py-4', 'md:py-6', 'lg:py-8',
    'sm:text-lg', 'md:text-xl', 'lg:text-2xl',
    'hidden', 'sm:block', 'md:block', 'lg:block',
    'sm:hidden', 'md:hidden', 'lg:hidden',
    
    // Dynamic classes that might be generated
    {
      pattern: /^(text|bg|border)-(primary|secondary|success|danger|warning|info)-(50|100|200|300|400|500|600|700|800|900)$/,
    }
  ],
  theme: {
    screens: {
      'xs': '480px',
      'sm': '640px',
      'md': '768px',
      'lg': '1024px',
      'xl': '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        primary: {
          50: '#EEF2FF',
          100: '#D9E1FF',
          200: '#B3C2FF',
          300: '#8DA4FF',
          400: '#6785FF',
          500: '#4166FF',
          600: '#1B3058', // Original primary
          700: '#152648',
          800: '#0F1D38',
          900: '#091328',
        },
        secondary: {
          50: '#F8F9FA',
          100: '#E9ECEF',
          200: '#DEE2E6',
          300: '#CED4DA',
          400: '#ADB5BD',
          500: '#6C757D',
          600: '#495057',
          700: '#343A40',
          800: '#212529',
          900: '#111315',
        },
        success: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#10B981',
          700: '#047857',
        },
        danger: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          500: '#EF4444',
          700: '#B91C1C',
        },
        warning: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          500: '#F59E0B',
          700: '#B45309',
        },
        info: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          500: '#3B82F6',
          700: '#1D4ED8',
        }
      },
      fontFamily: {
        'sans': ['Inter', 'Source Sans Pro', 'sans-serif'],
      },      borderRadius: {
        'base': '8px',
        'lg': '12px',
        'xl': '16px',
        '2xl': '20px',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },boxShadow: {
        'sm': '0 1px 3px 0 rgba(156, 163, 175, 0.15), 0 1px 2px 0 rgba(156, 163, 175, 0.1)',
        'DEFAULT': '0 1px 3px 0 rgba(156, 163, 175, 0.15), 0 1px 2px 0 rgba(156, 163, 175, 0.1)',
        'md': '0 4px 6px -1px rgba(156, 163, 175, 0.2), 0 2px 4px -1px rgba(156, 163, 175, 0.15)',
        'lg': '0 10px 15px -3px rgba(156, 163, 175, 0.25), 0 4px 6px -2px rgba(156, 163, 175, 0.2)',
        'xl': '0 20px 25px -5px rgba(156, 163, 175, 0.3), 0 10px 10px -5px rgba(156, 163, 175, 0.25)',
        'card': '0 2px 4px rgba(156, 163, 175, 0.1), 0 8px 16px rgba(156, 163, 175, 0.1)',
        'dropdown': '0 4px 6px -1px rgba(156, 163, 175, 0.2), 0 2px 4px -1px rgba(156, 163, 175, 0.15)',
        'button': '0 1px 3px 0 rgba(156, 163, 175, 0.15), 0 1px 2px 0 rgba(156, 163, 175, 0.1)',
      },
      animation: {
        'fadeInUp': 'fadeInUp 0.3s ease-out forwards',
        'fadeOutDown': 'fadeOutDown 0.3s ease-out forwards',
        'fadeIn': 'fadeIn 0.3s ease-out forwards',
        'spin-slow': 'spin 2s linear infinite',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        fadeOutDown: {
          '0%': { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(10px)' }
        }
      }
    },
  },  plugins: [
    require('@tailwindcss/forms'),
  ],
}