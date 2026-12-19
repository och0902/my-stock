import React from 'react';
import { StockCard } from './stock-card.jsx';

const SECTIONS = [
   { id: 'KOSPI', title: 'KOSPI', description: '코스피 중심 관심 종목과 ETF' },
   { id: 'KOSDAQ', title: 'KOSDAQ', description: '코스닥 시장 투자 ETF' },
];

export const StockSection = ({
   watchlist,
   quotesByCode,
   formatNumber,
   formatWon,
   formatSignedWon,
   getProfitLossColor,
}) => {
   const hasAny = watchlist.length > 0;

   if (!hasAny) {
      return (
         <div className='rounded-md border border-dashed border-neutral-300 bg-neutral-50 p-10 text-center'>
            <p className='text-sm text-neutral-500'>등록된 관심 종목이 없습니다. 위의 종목 관리에서 종목을 추가해 주세요.</p>
         </div>
      );
   }

   return (
      <div className='space-y-8' aria-live='polite' aria-label='관심 종목 시세'>
         {SECTIONS.map((section) => {
            const members = watchlist.filter((stock) => stock.group === section.id);
            if (!members.length) return null;

            return (
               <section key={section.id}>
                  <div className='flex items-center justify-between mb-3.5'>
                     <div>
                        <h3 className='text-base md:text-lg font-bold text-neutral-800'>{section.title}</h3>
                        <p className='text-xs text-neutral-500'>{section.description}</p>
                     </div>
                     <span className='rounded-full bg-neutral-100 border border-neutral-200 px-3 py-1 text-[11px] font-semibold text-neutral-600 tabular-nums'>
                        {String(members.length).padStart(2, '0')} 종목
                     </span>
                  </div>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                     {members.map((stock) => (
                        <StockCard
                           key={stock.id}
                           stock={stock}
                           quote={quotesByCode[stock.code]}
                           formatNumber={formatNumber}
                           formatWon={formatWon}
                           formatSignedWon={formatSignedWon}
                           getProfitLossColor={getProfitLossColor}
                        />
                     ))}
                  </div>
               </section>
            );
         })}
      </div>
   );
};
