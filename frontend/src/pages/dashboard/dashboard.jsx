import React, { useMemo } from 'react';
import {
   ArrowRightStartOnRectangleIcon,
   InformationCircleIcon,
} from '@heroicons/react/24/outline';

import { LoadingSpinner } from '../../components/spinner.jsx';
import { useDashboardData } from './hooks/use-dashboard-data.js';
import { PortfolioSummary } from './components/portfolio-summary.jsx';
import { MarketStatusStrip } from './components/market-status-strip.jsx';
import { IndexOverview } from './components/index-overview.jsx';
import { WatchlistManager } from './components/watchlist-manager.jsx';
import { StockSection } from './components/stock-section.jsx';

const DashboardPage = () => {
   const {
      userInfo,
      watchlist,
      quotesByCode,
      indices,
      lastUpdated,
      streamStatus,
      loading,
      saving,
      notice,
      formValues,
      managerOpen,
      portfolioSummary,
      setManagerOpen,
      clearNotice,
      formatNumber,
      formatWon,
      formatSignedWon,
      formatUpdateTime,
      getProfitLossColor,
      handleFormChange,
      handleResetForm,
      handleEditStock,
      handleSaveStock,
      handleDeleteStock,
      handleMoveStock,
      handleLogout,
   } = useDashboardData();

   const todayLabel = useMemo(
      () =>
         new Intl.DateTimeFormat('ko-KR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
         }).format(new Date()),
      []
   );

   if (loading) {
      return (
         <div className='w-full min-h-screen flex items-center justify-center bg-neutral-50'>
            <LoadingSpinner />
         </div>
      );
   }

   return (
      <div className='w-full min-h-screen bg-neutral-50 md:py-8'>
         <div className='container w-full max-w-5xl mx-auto px-4 py-6 md:p-8 bg-white md:shadow-md md:rounded-md'>
            {/* 헤더 (250604 디자인 기준) */}
            <header className='flex items-center justify-between gap-4 pb-5 mb-6 border-b border-neutral-200'>
               <div className='flex items-center gap-2.5 min-w-0'>
                  <img src='/ystory52-logo.svg' className='w-7 h-7 md:w-8 md:h-8 shrink-0' alt='ystory52 logo' />
                  <div className='min-w-0'>
                     <h1 className='text-lg md:text-2xl font-bold text-neutral-800 truncate'>
                        My Stock
                        <span className='hidden sm:inline ml-2 text-sm md:text-base font-medium text-neutral-500'>
                           - YStory52 금융자본 투자현황
                        </span>
                     </h1>
                     <p className='text-[11px] text-neutral-500'>KR MARKET · {todayLabel}</p>
                  </div>
               </div>
               <button
                  type='button'
                  onClick={handleLogout}
                  className='shrink-0 hover:bg-neutral-100 text-sm text-neutral-700 font-semibold py-2 px-3 border border-neutral-200 rounded-sm transition duration-200 flex items-center gap-1.5'
               >
                  <span className='hidden md:inline'>{userInfo?.name}</span>
                  <ArrowRightStartOnRectangleIcon className='h-5 w-5 text-red-600' />
               </button>
            </header>

            <main>
               <PortfolioSummary
                  portfolioSummary={portfolioSummary}
                  formatWon={formatWon}
                  formatSignedWon={formatSignedWon}
                  formatNumber={formatNumber}
                  getProfitLossColor={getProfitLossColor}
               />

               <MarketStatusStrip
                  watchCount={watchlist.length}
                  lastUpdated={lastUpdated}
                  streamStatus={streamStatus}
                  notice={notice}
                  onClearNotice={clearNotice}
                  formatUpdateTime={formatUpdateTime}
               />

               <IndexOverview
                  indices={indices}
                  formatNumber={formatNumber}
                  getProfitLossColor={getProfitLossColor}
               />

               <WatchlistManager
                  watchlist={watchlist}
                  formValues={formValues}
                  saving={saving}
                  isOpen={managerOpen}
                  onToggleOpen={() => setManagerOpen((prev) => !prev)}
                  onFormChange={handleFormChange}
                  onSubmit={handleSaveStock}
                  onReset={handleResetForm}
                  onEdit={handleEditStock}
                  onDelete={handleDeleteStock}
                  onMove={handleMoveStock}
                  formatWon={formatWon}
                  formatNumber={formatNumber}
               />

               <StockSection
                  watchlist={watchlist}
                  quotesByCode={quotesByCode}
                  formatNumber={formatNumber}
                  formatWon={formatWon}
                  formatSignedWon={formatSignedWon}
                  getProfitLossColor={getProfitLossColor}
               />

               <div className='mt-6 flex items-start gap-2 text-xs text-neutral-500'>
                  <InformationCircleIcon className='h-4 w-4 mt-0.5 shrink-0 text-neutral-400' />
                  <p>
                     장중에는 한국투자증권 WebSocket 체결가를 표시하고, 장 마감 후에는 현재가 조회 결과로 마지막 종가를 표시합니다.
                     투자 참고용입니다.
                  </p>
               </div>
            </main>

            <footer className='mt-10 pt-5 border-t border-neutral-200 flex flex-col sm:flex-row justify-between gap-2 text-[11px] text-neutral-400'>
               <span className='flex items-center gap-1.5 font-semibold text-neutral-500'>
                  <img src='/ystory52-logo.svg' className='w-3.5 h-3.5' alt='' />
                  MY STOCK · YStory52
               </span>
               <span>시세 정보는 투자 참고용이며 투자 판단의 책임은 이용자에게 있습니다.</span>
            </footer>
         </div>
      </div>
   );
};

export default DashboardPage;
