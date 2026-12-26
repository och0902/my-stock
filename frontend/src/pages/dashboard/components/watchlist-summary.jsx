import React from 'react';
import { ArrowTrendingUpIcon } from '@heroicons/react/24/outline';

export const WatchlistSummary = ({
   watchlistSummary,
   formatWon,
   formatSignedWon,
   formatNumber,
   getProfitLossColor,
   onOpenHistory,
}) => {
   const {
      investedTotal,
      marketTotal,
      profitTotal,
      returnRate,
      profitHigh,
      profitLow,
      profitHighRate,
      profitLowRate,
      previousDayProfit,
      previousDayRate,
      previousDayHigh,
      previousDayLow,
      previousDayHighRate,
      previousDayLowRate,
      complete,
      statusText,
   } = watchlistSummary;

   const profitColor = getProfitLossColor(profitTotal);
   const rateText = Number.isFinite(returnRate)
      ? `(${returnRate > 0 ? '+' : ''}${formatNumber(returnRate, 2)}%)`
      : '—';
   const previousRateText = Number.isFinite(previousDayRate)
      ? `(${previousDayRate > 0 ? '+' : ''}${formatNumber(previousDayRate, 2)}%)`
      : '—';
   const previousDayColor = getProfitLossColor(previousDayProfit);

   return (
      <section aria-label='보유 종목 평가 요약' className='mb-6 rounded-md border border-neutral-200 bg-white p-5 shadow-sm'>
         <div className='mb-4'>
            <div className='min-w-0'>
               <p className='text-[11px] font-semibold tracking-wider text-neutral-400 uppercase'>
                  Financial Investment Asset Valuation
               </p>
               <h2 className='text-lg md:text-xl font-bold text-neutral-800 mt-0.5'>
                  금융 투자 자산 평가
               </h2>
            </div>
            <div className='flex min-w-0 items-center justify-between gap-2'>
               <p className='min-w-0 truncate text-xs text-neutral-500'>{statusText}</p>
               <button
                  type='button'
                  onClick={onOpenHistory}
                  className='inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400'
               >
                  <ArrowTrendingUpIcon className='h-4 w-4' aria-hidden='true' />
                  금융 투자 자산 평가 이력
               </button>
            </div>
         </div>

         <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
            <div className='rounded-md bg-neutral-50 border border-neutral-100 p-4'>
               <p className='text-xs text-neutral-500 font-semibold mb-1'>
                  총 매입금액
               </p>
               <p className='text-lg md:text-xl font-bold text-neutral-800 tabular-nums truncate'>
                  {formatWon(investedTotal)}
               </p>
            </div>
            <div className='rounded-md bg-neutral-50 border border-neutral-100 p-4'>
               <p className='text-xs text-neutral-500 font-semibold mb-1'>
                  총 평가금액
               </p>
               <p className='text-lg md:text-xl font-bold text-neutral-800 tabular-nums truncate'>
                  {complete ? formatWon(marketTotal) : '—'}
               </p>
            </div>
            <div className='rounded-md bg-neutral-50 border border-neutral-100 p-4'>
               <p className='text-xs text-neutral-500 font-semibold mb-1 flex items-center gap-1.5 flex-wrap'>
                  <span>
                     평가손익
                  </span>
                  <span className={`text-[11px] font-medium tabular-nums ${profitColor}`}>
                     {rateText}
                  </span>
               </p>
               <p className={`text-lg md:text-xl font-bold tabular-nums truncate ${profitColor}`}>
                  {formatSignedWon(profitTotal)}
               </p>
               <p className='mt-1 text-[10px] leading-4 text-neutral-500'>
                  <p>
                     고가 {formatSignedWon(profitHigh)} ({Number.isFinite(profitHighRate) ? `${profitHighRate > 0 ? '+' : ''}${formatNumber(profitHighRate, 2)}%` : '—'})
                  </p>
                  <p>
                     저가 {formatSignedWon(profitLow)} ({Number.isFinite(profitLowRate) ? `${profitLowRate > 0 ? '+' : ''}${formatNumber(profitLowRate, 2)}%` : '—'})
                  </p>
               </p>
            </div>
            <div className='rounded-md bg-neutral-50 border border-neutral-100 p-4'>
               <p className='text-xs text-neutral-500 font-semibold mb-1 flex items-center gap-1.5 flex-wrap'>
                  <span>
                     전일비손익
                  </span>
                  <span className={`text-[11px] font-medium tabular-nums ${previousDayColor}`}>
                     {previousRateText}
                  </span>
               </p>
               <p className={`text-lg md:text-xl font-bold tabular-nums truncate ${previousDayColor}`}>
                  {complete ? formatSignedWon(previousDayProfit) : '—'}
               </p>
               <p className='mt-1 text-[10px] leading-4 text-neutral-500'>
                  <p>
                     고가 {formatSignedWon(previousDayHigh)} ({Number.isFinite(previousDayHighRate) ? `${previousDayHighRate > 0 ? '+' : ''}${formatNumber(previousDayHighRate, 2)}%` : '—'})
                  </p>
                  <p>
                     저가 {formatSignedWon(previousDayLow)} ({Number.isFinite(previousDayLowRate) ? `${previousDayLowRate > 0 ? '+' : ''}${formatNumber(previousDayLowRate, 2)}%` : '—'})
                  </p>
               </p>
            </div>
         </div>
      </section>
   );
};
