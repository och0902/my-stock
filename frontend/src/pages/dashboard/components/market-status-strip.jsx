import React from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

export const MarketStatusStrip = ({
   watchCount,
   lastUpdated,
   streamStatus,
   notice,
   onClearNotice,
   formatUpdateTime,
}) => {
   const isConnected = streamStatus === '실시간 연결됨';

   return (
      <div className='mb-6'>
         <div className='flex flex-wrap items-center justify-between gap-3 py-3 border-y border-neutral-200 text-xs text-neutral-600'>
            <div className='flex flex-wrap items-center gap-4'>
               <div className='flex items-center gap-2'>
                  <span
                     className={`inline-block h-2 w-2 rounded-full ${
                        isConnected ? 'bg-emerald-500' : 'bg-amber-400'
                     }`}
                  />
                  <span className='text-[11px] font-medium text-neutral-500'>DATA SOURCE</span>
                  <span className='font-semibold text-neutral-700'>한국투자증권 실시간 WebSocket</span>
               </div>
               <div className='hidden sm:block h-3 w-px bg-neutral-200' />
               <div className='flex items-center gap-2'>
                  <span className='text-[11px] font-medium text-neutral-500'>WATCHLIST</span>
                  <span className='font-semibold text-neutral-700 tabular-nums'>{watchCount}개</span>
               </div>
            </div>
            <div className='flex items-center gap-2'>
               <span className='text-[11px] font-medium text-neutral-500'>LAST UPDATED</span>
               <span className='font-mono text-[11px] text-neutral-700 tabular-nums'>
                  {formatUpdateTime(lastUpdated)}
               </span>
            </div>
         </div>

         {notice?.message && (
            <div
               role='status'
               className={`mt-4 flex items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-xs ${
                  notice.kind === 'success'
                     ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                     : notice.kind === 'info'
                     ? 'border-amber-200 bg-amber-50 text-amber-800'
                     : 'border-red-200 bg-red-50 text-red-700'
               }`}
            >
               <span>{notice.message}</span>
               <button
                  type='button'
                  onClick={onClearNotice}
                  aria-label='알림 닫기'
                  className='p-0.5 rounded hover:bg-black/5'
               >
                  <XMarkIcon className='h-4 w-4' />
               </button>
            </div>
         )}
      </div>
   );
};
