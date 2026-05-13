import React, { useCallback } from 'react';

import { useByTraderData } from './hooks/use-by-trader-data';
import { LoadingSpinner } from '../../components/spinner';
import { TraderManagement } from './components/trader-management';
import { StockPortfolio } from './components/stock-portfolio';
import { TraderSummary } from './components/trader-summary';
import { StockFormModal } from './components/stock-form-modal';
import { TraderFormModal } from './components/trader-form-modal';

import {
   Squares2X2Icon, ArrowRightStartOnRectangleIcon, PlusIcon, ArrowPathIcon
} from '@heroicons/react/24/outline';


const ByTraderPage = () => {
   const {
      traders, selectedTrader, stocks, portfolioSummary,
      loading, error, successMessage, dataRefreshDate,
      showStockModal, stockToEdit, showTraderModal, traderToEdit,
      setSelectedTrader, setError, setSuccessMessage,

      formatNumber, getProfitLossColor, formatDisplayDate,
      getTraderName, handleRefreshData,
      handleOpenAddTraderModal, handleOpenEditTraderModal, handleCloseTraderModal, handleSaveTrader, handleDeleteTrader,
      handleOpenAddStockModal, handleOpenEditStockModal, handleCloseStockModal, handleSaveStock, handleDeleteStock,
   } = useByTraderData();

   const userInfoString = localStorage.getItem('userInfo');
   const userInfo = userInfoString ? JSON.parse(userInfoString) : null;

   const handleLogout = useCallback(() => {
      localStorage.removeItem('userInfo');
      window.location.href = '/';
   }, []);

   const formattedDate = formatDisplayDate(dataRefreshDate);

   return (
      <div className='w-full flex items-center justify-center bg-neutral-50 min-h-screen md:py-8'>
         {loading ? (
               <div className='text-center text-neutral-700'><LoadingSpinner /></div>
         ) : (
            <div className='container w-full md:min-w-[768px] lg:min-w-[1024px] mx-auto px-2 py-8 md:p-8 bg-white md:shadow-md md:rounded-md'>
               <div className='flex justify-between items-center mb-6'>
                  <h2 className='text-xl md:text-2xl font-bold text-neutral-700 flex items-center gap-2'>
                     <img src='ystory52-logo.svg' className='w-6 md:w-8 h-6 md:h-8' alt='ystory52 logo' />
                     YStory52주식
                     <div className='text-sm md:text-base mb-[-8px]'>투자자별</div>
                  </h2>
                  <div className='flex gap-2'>
                     <button
                        onClick={() => { window.location.href = '/by-stock'; }}
                        className='hover:bg-neutral-200 text-sm text-neutral-700 font-semibold py-2 px-3 border-[1px] rounded-sm transition duration-300 ease-in-out flex items-center justify-center'
                     >
                        <Squares2X2Icon className='h-5 w-5 md:mr-1' />
                        <span className='hidden md:block'>종목별</span>
                     </button>
                     <button
                        onClick={handleLogout}
                        className='hover:bg-neutral-200 text-sm text-neutral-700 font-semibold py-2 px-3 border-[1px] rounded-sm transition duration-300 ease-in-out flex items-center justify-center'
                     >
                        <span className='hidden md:block mr-1'>{userInfo?.name}</span>
                        <ArrowRightStartOnRectangleIcon className='h-5 w-5 text-red-600' />
                     </button>
                  </div>
               </div>

               <TraderManagement
                  traders={traders}
                  selectedTrader={selectedTrader}
                  setSelectedTrader={(e) => {
                     setSelectedTrader(e.target.value);
                     setError('');
                     setSuccessMessage('');
                  }}
                  handleOpenAddTraderModal={handleOpenAddTraderModal}
                  handleOpenEditTraderModal={handleOpenEditTraderModal}
                  handleDeleteTrader={handleDeleteTrader}
               />

               <h3 className='md:text-xl font-semibold text-neutral-700 mt-8 md:pl-2'>
                  # {getTraderName()}님의 포트폴리오 현황
               </h3>

               <div className='flex justify-between items-center space-x-4 mb-4 py-2 border-b border-neutral-200'>
                  <p className='text-xs text-neutral-600'>
                     * 기준 : <strong className='text-sm'>{formattedDate+' 종가' || '날짜 정보 없음'}</strong>
                  </p>
                  <div className='flex gap-x-2'>
                     <button
                        onClick={handleOpenAddStockModal}
                        disabled={!selectedTrader}
                        className={`hover:bg-neutral-200 text-sm text-neutral-700 font-semibold p-2 md:px-4 border-[1px] rounded-sm transition duration-300 ease-in-out flex items-center justify-center ${!selectedTrader ? 'opacity-50 cursor-not-allowed' : ''}`}
                     >
                        <PlusIcon className='h-5 w-5 md:mr-1' />
                        <span className='hidden md:block'>종목추가</span>
                     </button>
                     <button
                        onClick={handleRefreshData}
                        disabled={!selectedTrader}
                        className={`hover:bg-neutral-200 text-sm text-neutral-700 font-semibold p-2 md:px-4 border-[1px] rounded-sm transition duration-300 ease-in-out flex items-center justify-center ${!selectedTrader ? 'opacity-50 cursor-not-allowed' : ''}`}
                     >
                        <ArrowPathIcon className='h-5 w-5 md:mr-1' />
                        <span className='hidden md:block'>데이터갱신</span>
                     </button>
                  </div>
               </div>

               {successMessage && (
                  <p className='text-emerald-600 mb-4 text-center animate-fade-in'>✅ {successMessage}</p>
               )}

               {error ? (
                  <p className='text-red-600 mb-4 text-center animate-pulse'>⚠️ {error}</p>
               ) : (
                  <>
                     <StockPortfolio
                        stocks={stocks}
                        handleOpenEditStockModal={handleOpenEditStockModal}
                        handleDeleteStock={handleDeleteStock}
                        formatNumber={formatNumber}
                        getProfitLossColor={getProfitLossColor}
                     />

                     <TraderSummary
                        portfolioSummary={portfolioSummary}
                        selectedTrader={selectedTrader}
                        stocksLength={stocks ? stocks.length : 0}
                        formatNumber={formatNumber}
                        getProfitLossColor={getProfitLossColor}
                     />

                     <StockFormModal
                        show={showStockModal}
                        onClose={handleCloseStockModal}
                        onSave={handleSaveStock}
                        stockToEdit={stockToEdit}
                     />

                     <TraderFormModal
                        show={showTraderModal}
                        onClose={handleCloseTraderModal}
                        onSave={handleSaveTrader}
                        traderToEdit={traderToEdit}
                     />
                  </>
               )}
            </div>
         )}
      </div>
   );
}

export default ByTraderPage;