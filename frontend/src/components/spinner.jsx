import React from 'react';

export const LoadingSpinner = ({ size = 'md', color = 'text-neutral-600' }) => {
    // size에 따른 Tailwind CSS 클래스 매핑
   const spinnerSize = {
         sm: 'h-8 w-8 border-2',
         md: 'h-12 w-12 border-2',
         lg: 'h-16 w-16 border-4',
         xl: 'h-20 w-20 border-4',
   }[size];

   return (
      <div className='flex justify-center items-center'>
         <div
            className={`animate-spin rounded-full ${spinnerSize} ${color} border-t-transparent`}
            role='status'
         >
            <span className='sr-only'>Loading...</span> {/* 스크린 리더용 텍스트 */}
         </div>
      </div>
   );
};