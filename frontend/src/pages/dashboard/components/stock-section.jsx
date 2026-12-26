import React from 'react';
import { StockCard } from './stock-card.jsx';

const SECTIONS = [
   { id: 'KOSPI', title: 'KOSPI', description: '코스피 관심 종목 및 ETF' },
   { id: 'KOSDAQ', title: 'KOSDAQ', description: '코스닥 관심 종목 및 ETF' },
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
            <p className='text-sm text-neutral-500'>
               등록된 관심 종목이 없습니다. 위의 종목 관리에서 종목을 추가해 주세요.
            </p>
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
                  <div className='mb-3.5'>
                     <div>
                        <h3 className='text-base md:text-lg font-bold text-neutral-800'>
                           {section.title}
                        </h3>
                        <div className='flex items-center justify-between gap-2'>
                           <p className='text-xs text-neutral-500'>
                              {section.description}
                           </p>
                           <p className='text-xs text-neutral-500'>
                              {members.length} 종목
                           </p>
                        </div>
                     </div>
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
