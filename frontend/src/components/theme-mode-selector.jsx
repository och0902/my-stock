import React from 'react';
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';

export const ThemeModeSelector = ({ value, onChange }) => {
   const isDark = value === 'dark';
   const Icon = isDark ? MoonIcon : SunIcon;
   const nextMode = isDark ? 'light' : 'dark';

   return (
      <button
         type='button'
         aria-label={`다음 테마: ${isDark ? '라이트 모드' : '다크 모드'}`}
         title={`${isDark ? '다크' : '라이트'} 모드 · 눌러서 ${isDark ? '라이트' : '다크'} 모드로 전환`}
         onClick={() => onChange(nextMode)}
         className='rounded-full p-2 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400'
      >
         <Icon className='h-5 w-5' aria-hidden='true' />
      </button>
   );
};
