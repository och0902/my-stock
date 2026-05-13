import React, { useCallback } from 'react';
import { StockSummary } from './components/stock-summary';
import { PortfolioSummary } from './components/portfolio-summary';
import { useByStockData } from './hooks/use-by-stock-data';

import { ArrowRightStartOnRectangleIcon, UserIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { LoadingSpinner } from '../../components/spinner';

const ByStockDataPage = () => {

   const userInfoString = localStorage.getItem('userInfo');
   const userInfo = userInfoString ? JSON.parse(userInfoString) : null;

   const {
      traders, overallStocks, overallPortfolioSummary,
      loading, error, dataRefreshDate, 

      formatNumber, getProfitLossColor, formatDisplayDate, handleRefreshAllData,
   } = useByStockData();

   const handleLogout = useCallback(() => {
      localStorage.removeItem('userInfo');
      window.location.href = '/';
   }, []);

   const formattedDate = formatDisplayDate(dataRefreshDate);

   return (
      <div className='w-full flex items-center justify-center bg-neutral-50 min-h-screen lg:py-8'>
         {loading ? (
               <div className='text-center text-neutral-700'><LoadingSpinner /></div>
         ) : (
            <div className='container w-full md:min-w-[768px] lg:min-w-[1024px] mx-auto px-2 py-8 xl:p-8 bg-white lg:shadow-md lg:rounded-md'>
               <div className='flex justify-between items-center mb-6'>
               <h2 className='text-xl md:text-2xl font-bold text-neutral-700 flex items-center gap-2'>
                     <img src='ystory52-logo.svg' className='w-6 md:w-8 h-6 md:h-8' alt='ystory52 logo' />
                     YStory52주식
                     <div className='text-sm md:text-base mb-[-8px]'>종목별</div>
                  </h2>
                  <div className='flex gap-2'>
                     <button
                        onClick={() => { window.location.href = '/by-trader'; }}
                        className='hover:bg-neutral-200 text-sm text-neutral-700 font-semibold py-2 px-3 border-[1px] rounded-sm transition duration-300 ease-in-out flex items-center justify-center'
                     >
                        <UserIcon className='h-5 w-5 md:mr-1' />
                        <span className='hidden md:block'>투자자별</span>
                     </button>
                     <button
                        onClick={handleLogout}
                        className='hover:bg-neutral-200 text-sm text-neutral-700 font-semibold py-2 px-3 border-[1px] rounded-sm transition duration-300 ease-in-out flex items-center justify-center'
                     >
                        <span className='hidden md:block mr-1'>{userInfo?.name}</span>
                        <ArrowRightStartOnRectangleIcon className='h-5 w-5 md:mr-1 text-red-600' />
                     </button>
                  </div>
               </div>

               <h3 className='text-lg md:text-xl font-semibold text-neutral-700 mt-8 md:pl-2'>
                  주식종목 현황
               </h3>

               <div className='flex justify-between items-center space-x-4 mb-4 py-2 border-b border-neutral-200'>
                  <p className='text-xs text-neutral-600'>
                        * 기준 : <strong className='text-sm'>{formattedDate+' 종가' || '날짜 정보 없음'}</strong>
                  </p>
                  <button
                     onClick={handleRefreshAllData}
                     className='hover:bg-neutral-200 text-sm text-neutral-700 font-semibold py-2 px-4 border-[1px] rounded-sm transition duration-300 ease-in-out flex items-center justify-center'
                  >
                     <ArrowPathIcon className='h-5 w-5 md:mr-1' />
                     <span className='hidden md:block'>데이터갱신</span>
                  </button>
               </div>

               {error ? (
                  <p className='text-red-600 mb-4 text-center animate-pulse'>⚠️ {error}</p>
               ) : (
                  <>
                     <StockSummary
                        overallStocks={overallStocks}
                        formatNumber={formatNumber}
                        getProfitLossColor={getProfitLossColor}
                        traders={traders} 
                     />
                     <PortfolioSummary
                        overallPortfolioSummary={overallPortfolioSummary}
                        formatNumber={formatNumber}
                        getProfitLossColor={getProfitLossColor}
                        overallStocksLength={overallStocks.length}
                     />
                  </>
               )}
            </div>
         )}
      </div>
   );
}

export default ByStockDataPage;