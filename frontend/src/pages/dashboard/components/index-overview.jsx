import React from 'react';

const INDEX_ITEMS = [
   { key: 'KOSPI', label: '종합지수', dotClass: 'bg-neutral-700' },
   { key: 'KOSDAQ', label: '종합지수', dotClass: 'bg-blue-600' },
];

export const IndexOverview = ({ indices, investorFlows, formatNumber, getProfitLossColor }) => {
   return (
      <section aria-label='시장 지수' className='mb-6'>
         <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            {INDEX_ITEMS.map(({ key, label, dotClass }) => {
               const quote = indices[key];
               const delta = Number(quote?.change);
               const sign = delta > 0 ? '+' : '';
               const colorClass = quote ? getProfitLossColor(delta) : 'text-neutral-500';

               return (
                  <article
                     key={key}
                     className='rounded-md border border-neutral-200 bg-white p-5 shadow-sm'
                  >
                     <div className='flex items-center justify-between mb-3'>
                        <div className='flex items-center gap-2'>
                           <span className={`inline-block h-2 w-2 rounded-full ${dotClass}`} />
                           <span className='text-xs font-bold tracking-wider text-neutral-700'>{key}</span>
                        </div>
                        <span className='text-[11px] text-neutral-400'>{label}</span>
                     </div>
                     <p className='text-2xl md:text-3xl font-bold text-neutral-800 tabular-nums tracking-tight'>
                        {quote ? formatNumber(quote.price, 2) : '—'}
                     </p>
                     <p className={`mt-2 text-xs font-semibold tabular-nums ${colorClass}`}>
                        {quote
                           ? `${sign}${formatNumber(delta, 2)} (${sign}${formatNumber(quote.changeRate, 2)}%)`
                           : '지수 조회 중'}
                     </p>
                  <div className='mt-4 border-t border-neutral-100 pt-3'>
                     <p className='mb-2 text-[10px] font-medium text-neutral-400'>당일 순매수 (억원)</p>
                     <div className='grid grid-cols-3 gap-2'>
                        {[
                           ['개인', investorFlows[key]?.individual],
                           ['외국인', investorFlows[key]?.foreign],
                           ['기관종합', investorFlows[key]?.institution],
                        ].map(([name, value]) => {
                           const amount = Number(value);
                           const amountColor = Number.isFinite(amount) ? getProfitLossColor(amount) : 'text-neutral-400';
                           const displayValue = value === null || value === undefined ? '—' : formatNumber(amount, 1);
                           return (
                              <div key={name} className='min-w-0'>
                                 <span className='block text-[10px] text-neutral-500'>{name}</span>
                                 <strong className={`mt-0.5 block truncate text-xs font-semibold tabular-nums ${amountColor}`}>
                                    {displayValue}
                                 </strong>
                              </div>
                           );
                        })}
                     </div>
                  </div>
                  </article>
               );
            })}
         </div>
      </section>
   );
};
