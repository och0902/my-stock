import React from 'react';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import { useDashboardData } from '../hooks/use-dashboard-data.js';
import { LoadingSpinner } from '../../../components/spinner.jsx';
import { StockSection } from './stock-section.jsx';

export const WatchlistDetails = () => {
   const navigate = useNavigate();
   const {
      watchlist,
      quotesByCode,
      loading,
      lastUpdated,
      streamStatus,
      formatNumber,
      formatWon,
      formatSignedWon,
      formatUpdateTime,
      getProfitLossColor,
   } = useDashboardData();

   if (loading) {
      return (
         <div className='flex min-h-screen w-full items-center justify-center bg-neutral-50'>
            <LoadingSpinner />
         </div>
      );
   }

   return (
      <main className='min-h-screen w-full bg-neutral-50 md:py-8'>
         <div className='container mx-auto w-full max-w-5xl bg-white px-4 py-6 md:rounded-md md:p-8 md:shadow-md'>
            <button
               type='button'
               onClick={() => navigate('/dashboard')}
               className='mb-5 inline-flex items-center gap-2 rounded px-2 py-1.5 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            >
               <ArrowLeftIcon className='h-4 w-4' aria-hidden='true' />
               자산 평가 & 시세 요약
            </button>

            <div className='mb-5'>
               <p className='text-[11px] font-semibold tracking-wider text-neutral-400'>
                  STOCKS DETAILS
               </p>
               <h1 className='text-lg font-bold text-neutral-800 md:text-2xl'>
                  관심 종목 시세 DETAILS
               </h1>
               <p>
                  <span className='text-[10px] font-semibold tracking-wide text-neutral-400'>
                     DATA SOURCE
                  </span>
                  <span className='ml-2 font-semibold text-neutral-700'>
                     한국투자증권 실시간 WebSocket
                     </span>
               </p>
            </div>

            <div className='mb-6 flex items-baseline justify-between rounded-md border border-neutral-200 shadow-sm p-4 text-xs sm:grid-cols-3' aria-label='시세 연결 정보'>
               <div>
                  <p className='text-[10px] font-semibold tracking-wide text-neutral-400'>
                     CONNECTION
                  </p>
                  <p className='mt-1 font-semibold text-neutral-700'>
                     {streamStatus}
                  </p>
               </div>
               <div>
                  <p className='text-[10px] font-semibold tracking-wide text-neutral-400'>
                     LAST UPDATED
                  </p>
                  <p className='mt-1 font-mono font-semibold text-neutral-700'>
                     {formatUpdateTime(lastUpdated)}
                  </p>
               </div>
            </div>

            <StockSection
               watchlist={watchlist}
               quotesByCode={quotesByCode}
               formatNumber={formatNumber}
               formatWon={formatWon}
               formatSignedWon={formatSignedWon}
               getProfitLossColor={getProfitLossColor}
            />
         </div>
      </main>
   );
};
