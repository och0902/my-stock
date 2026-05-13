import React from 'react';

export const TraderSummary = ({
   portfolioSummary, selectedTrader, stocksLength, 
   formatNumber, getProfitLossColor,
}) => {

   const validSummary = portfolioSummary || {
      totalPurchaseAmount: 0,
      totalCurrentValue: 0,
      totalProfitLoss: 0,
      overallReturnRate: 0,
   };

   if (!selectedTrader || stocksLength === 0) {
      return (
         <div className='w-full bg-white p-6 rounded-md shadow-sm mt-8'>
            <p className='text-center text-sm text-neutral-500 py-4'>
               투자자 및 주식이 등록되면 요약 정보가 표시됩니다.
            </p>
         </div>
      );
   };

   return (
      <div className='w-full mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4 text-center'>
         <div className='py-4 bg-neutral-50 rounded-md shadow-sm'>
            <p className='text-xs text-neutral-500 font-semibold mb-1'>총 매수금액</p>
            <p className='font-bold text-neutral-800'>
                  {formatNumber(validSummary.totalPurchaseAmount)}
            </p>
         </div>
         <div className='py-4 bg-neutral-50 rounded-md shadow-sm'>
            <p className='text-xs text-neutral-500 font-semibold mb-1'>총 현재가치</p>
            <p className='font-bold text-neutral-800'>
                  {formatNumber(validSummary.totalCurrentValue)}
            </p>
         </div>
         <div className='py-4 bg-green-50 rounded-md shadow-sm' style={{ backgroundColor: getProfitLossColor(validSummary.totalProfitLoss, true) }}>
            <p className='text-xs text-neutral-500 font-semibold mb-1'>총 손익</p>
            <p className={`font-bold ${getProfitLossColor(validSummary.totalProfitLoss)}`}>
                  {formatNumber(validSummary.totalProfitLoss)}
            </p>
         </div>
         <div className='py-4 bg-blue-50 rounded-md shadow-sm' style={{ backgroundColor: getProfitLossColor(validSummary.overallReturnRate, true) }}>
            <p className='text-xs text-neutral-500 font-semibold mb-1'>총 수익률</p>
            <p className={`font-bold ${getProfitLossColor(validSummary.overallReturnRate)}`}>
                  {formatNumber(validSummary.overallReturnRate)}%
            </p>
         </div>
      </div>
   );
}