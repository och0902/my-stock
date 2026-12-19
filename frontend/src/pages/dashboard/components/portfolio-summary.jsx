import React from 'react';

export const PortfolioSummary = ({
   portfolioSummary,
   formatWon,
   formatSignedWon,
   formatNumber,
   getProfitLossColor,
}) => {
   const {
      holdingCount,
      investedTotal,
      marketTotal,
      profitTotal,
      returnRate,
      complete,
      statusText,
   } = portfolioSummary;

   const profitColor = getProfitLossColor(profitTotal);
   const rateText = Number.isFinite(returnRate)
      ? `(${returnRate > 0 ? '+' : ''}${formatNumber(returnRate, 2)}%)`
      : '—';

   return (
      <section aria-label='보유 종목 평가 요약' className='mb-6 rounded-md border border-neutral-200 bg-white p-5 shadow-sm'>
         <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4'>
            <div>
               <p className='text-[11px] font-semibold tracking-wider text-neutral-400 uppercase'>PORTFOLIO</p>
               <h3 className='text-lg font-bold text-neutral-800 mt-0.5'>YStory52 주식 평가 현황</h3>
            </div>
            <p className='text-xs text-neutral-500'>{statusText}</p>
         </div>

         <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
            <div className='rounded-md bg-neutral-50 border border-neutral-100 p-4'>
               <p className='text-xs text-neutral-500 font-semibold mb-1'>보유 종목</p>
               <p className='text-lg md:text-xl font-bold text-neutral-800 tabular-nums'>
                  {holdingCount}
                  <span className='ml-1 text-xs font-normal text-neutral-500'>개</span>
               </p>
            </div>
            <div className='rounded-md bg-neutral-50 border border-neutral-100 p-4'>
               <p className='text-xs text-neutral-500 font-semibold mb-1'>총 매입금액</p>
               <p className='text-lg md:text-xl font-bold text-neutral-800 tabular-nums truncate'>
                  {formatWon(investedTotal)}
               </p>
            </div>
            <div className='rounded-md bg-neutral-50 border border-neutral-100 p-4'>
               <p className='text-xs text-neutral-500 font-semibold mb-1'>총 평가금액</p>
               <p className='text-lg md:text-xl font-bold text-neutral-800 tabular-nums truncate'>
                  {complete ? formatWon(marketTotal) : '—'}
               </p>
            </div>
            <div className='rounded-md bg-neutral-50 border border-neutral-100 p-4'>
               <p className='text-xs text-neutral-500 font-semibold mb-1 flex items-center gap-1.5 flex-wrap'>
                  <span>평가손익</span>
                  <span className={`text-[11px] font-medium tabular-nums ${profitColor}`}>{rateText}</span>
               </p>
               <p className={`text-lg md:text-xl font-bold tabular-nums truncate ${profitColor}`}>
                  {formatSignedWon(profitTotal)}
               </p>
            </div>
         </div>
      </section>
   );
};
