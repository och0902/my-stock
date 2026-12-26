import React from 'react';

export const StockCard = ({
   stock,
   quote,
   formatNumber,
   formatWon,
   formatSignedWon,
   getProfitLossColor,
}) => {
   const price = quote?.price;
   const hasPrice = Number.isFinite(Number(price));
   const delta = Number(quote?.change);
   const sign = delta > 0 ? '+' : '';
   const changeColor = quote ? getProfitLossColor(delta) : 'text-neutral-400';

   const quantity = Number(stock.quantity || 0);
   const purchasePrice = Number(stock.purchasePrice || 0);
   const cost = purchasePrice * quantity;
   const positionValue = hasPrice ? Number(price) * quantity : NaN;
   const positionProfit = quantity > 0 && Number.isFinite(positionValue) ? positionValue - cost : NaN;
   const positionReturn = cost > 0 && Number.isFinite(positionProfit) ? (positionProfit / cost) * 100 : NaN;
   const profitColor = getProfitLossColor(positionProfit);
   const previousClose = Number(quote?.previousClose);
   const hasPreviousClose = Number.isFinite(previousClose) && previousClose > 0;
   const previousDayProfit = quantity > 0 && hasPrice && hasPreviousClose
      ? (Number(price) - previousClose) * quantity
      : NaN;
   const previousDayRate = hasPrice && hasPreviousClose
      ? ((Number(price) - previousClose) / previousClose) * 100
      : NaN;
   const previousDayColor = getProfitLossColor(previousDayProfit);
   const referencePrice = Number(price);
   const getReferencePercent = (value) => {
      const amount = Number(value);
      if (!Number.isFinite(amount) || !(referencePrice > 0)) return null;
      return ((amount - referencePrice) / referencePrice) * 100;
   };
   const formatReferencePercent = (value) => {
      const percent = getReferencePercent(value);
      if (percent === null) return '—';
      return `${percent > 0 ? '+' : ''}${formatNumber(percent, 2)}%`;
   };
   const getReferencePercentColor = (value) => {
      const percent = getReferencePercent(value);
      return percent === null ? 'text-neutral-400' : getProfitLossColor(percent);
   };

   const isStock = stock.type === '주식';
   const mark = isStock ? stock.name.slice(0, 1) : 'E';
   const markStyle = isStock
      ? stock.code === '005930'
         ? 'bg-blue-50 text-blue-700'
         : 'bg-neutral-100 text-neutral-700'
      : 'bg-emerald-50 text-emerald-700';

   return (
      <article className='rounded-md border border-neutral-200 bg-white p-5 shadow-sm min-w-0 hover:border-neutral-300 transition-colors'>
         <div className='flex items-start justify-between gap-2'>
            <div className='flex items-center gap-3 min-w-0'>
               <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-md text-sm font-bold ${markStyle}`}
               >
                  {mark}
               </span>
               <div className='min-w-0'>
                  <h4 className='text-sm font-bold text-neutral-800 truncate'>{stock.name}</h4>
                  <p className='text-[11px] text-neutral-400 font-mono mt-0.5'>
                     {stock.code} · {stock.type}
                  </p>
               </div>
            </div>
         </div>

         <div className='py-4'>
            <div className='flex items-baseline gap-2'>
               <span className='text-2xl md:text-3xl font-bold text-neutral-900 tabular-nums tracking-tight'>
                  {hasPrice ? formatNumber(price) : '—'}
               </span>
               {hasPrice && (
                  <span className='text-[11px] font-medium text-neutral-400'>
                     {quote.source === 'rest' ? '종가' : '실시간'}
                  </span>
               )}
            </div>
            <div className={`mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold tabular-nums ${changeColor}`}>
               {quote ? (
                  <>
                     <span className='text-[10px]'>
                        {delta > 0 ? '▲' : delta < 0 ? '▼' : '—'}
                     </span>
                     <span>{sign}{formatNumber(delta)}</span>
                     <span className='font-medium'>({sign}{formatNumber(quote.changeRate, 2)}%)</span>
                     <span className='text-[11px] font-normal text-neutral-400'>전일 대비</span>
                  </>
               ) : (
                  <span className='font-normal'>시세 조회 대기</span>
               )}
            </div>
         </div>

         <div className='mb-4 flex items-center justify-between gap-3 rounded-md bg-neutral-50 border border-neutral-100 px-3 py-2.5'>
            <div className='min-w-0'>
               <p className='text-[11px] text-neutral-500 truncate'>
                  보유 {formatNumber(quantity)}주 · 매입단가 {formatWon(purchasePrice)}
               </p>
               <p className='mt-0.5 text-xs font-semibold text-neutral-600 tabular-nums'>
                  매입금액 {quantity > 0 ? formatWon(cost) : '—'}
               </p>
               <p className='mt-0.5 text-xs font-semibold text-neutral-700 tabular-nums'>
                  평가금액 {quantity > 0 && hasPrice ? formatWon(positionValue) : '—'}
               </p>
            </div>
            <div className='shrink-0 text-right'>
               <p className='text-[10px] text-neutral-400'>평가손익</p>
               <p className='flex items-baseline justify-end gap-1 whitespace-nowrap'>
                  <span className={`text-xs font-bold tabular-nums ${profitColor}`}>
                     {quantity > 0 && hasPrice ? formatSignedWon(positionProfit) : '—'}
                  </span>
                  <span className={`text-[10px] tabular-nums ${Number.isFinite(positionReturn) ? profitColor : 'text-neutral-400'}`}>
                     {Number.isFinite(positionReturn)
                        ? `(${positionReturn > 0 ? '+' : ''}${formatNumber(positionReturn, 2)}%)`
                        : '—'}
                  </span>
               </p>
               <p className='mt-1.5 text-[10px] text-neutral-400'>전일비손익</p>
               <p className='flex items-baseline justify-end gap-1 whitespace-nowrap'>
                  <span className={`text-xs font-bold tabular-nums ${previousDayColor}`}>
                     {Number.isFinite(previousDayProfit) ? formatSignedWon(previousDayProfit) : '—'}
                  </span>
                  <span className={`text-[10px] tabular-nums ${Number.isFinite(previousDayRate) ? previousDayColor : 'text-neutral-400'}`}>
                     {Number.isFinite(previousDayRate)
                        ? `(${previousDayRate > 0 ? '+' : ''}${formatNumber(previousDayRate, 2)}%)`
                        : '—'}
                  </span>
               </p>
            </div>
         </div>

         <div className='grid grid-cols-4 gap-2 pt-3 border-t border-neutral-100'>
            <div>
               <span className='block text-[10px] text-neutral-400'>시가</span>
               <strong className='block mt-0.5 text-xs font-semibold text-neutral-700 tabular-nums truncate'>
                  {quote ? `${formatNumber(quote.open)}원` : '—'}
               </strong>
               <small className={`mt-0.5 block text-[10px] tabular-nums ${getReferencePercentColor(quote?.open)}`}>
                  {formatReferencePercent(quote?.open)}
               </small>
            </div>
            <div>
               <span className='block text-[10px] text-neutral-400'>고가</span>
               <strong className='block mt-0.5 text-xs font-semibold text-neutral-700 tabular-nums truncate'>
                  {quote ? `${formatNumber(quote.high)}원` : '—'}
               </strong>
               <small className={`mt-0.5 block text-[10px] tabular-nums ${getReferencePercentColor(quote?.high)}`}>
                  {formatReferencePercent(quote?.high)}
               </small>
            </div>
            <div>
               <span className='block text-[10px] text-neutral-400'>저가</span>
               <strong className='block mt-0.5 text-xs font-semibold text-neutral-700 tabular-nums truncate'>
                  {quote ? `${formatNumber(quote.low)}원` : '—'}
               </strong>
               <small className={`mt-0.5 block text-[10px] tabular-nums ${getReferencePercentColor(quote?.low)}`}>
                  {formatReferencePercent(quote?.low)}
               </small>
            </div>
            <div>
               <span className='block text-[10px] text-neutral-400'>거래량</span>
               <strong className='block mt-0.5 text-xs font-semibold text-neutral-700 tabular-nums truncate'>
                  {quote ? `${formatNumber(quote.volume)}주` : '—'}
               </strong>
            </div>
         </div>
      </article>
   );
};
