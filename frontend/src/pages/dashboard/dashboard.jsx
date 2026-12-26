import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
   ArrowRightStartOnRectangleIcon,
   ChartBarSquareIcon,
   InformationCircleIcon,
} from '@heroicons/react/24/outline';

import { LoadingSpinner } from '../../components/spinner.jsx';
import { useDashboardData } from './hooks/use-dashboard-data.js';
import { WatchlistSummary } from './components/watchlist-summary.jsx';
import { WatchlistManager } from './components/watchlist-manager.jsx';
import { ThemeModeSelector } from '../../components/theme-mode-selector.jsx';

const DashboardPage = ({ themeMode, onThemeModeChange }) => {
   const navigate = useNavigate();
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
      watchlistSummary,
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
                  <img src='/ystory52-logo.svg' className='w-8 h-8 md:w-12 md:h-12 shrink-0' alt='ystory52 logo' />
                  <div className='min-w-0'>
                     <h1 className='text-xl md:text-3xl font-bold text-neutral-800 truncate'>
                        My Stock
                        <span className='hidden sm:inline ml-2 text-sm md:text-base font-medium text-neutral-500'>
                           금융 투자 자산 현황
                        </span>
                     </h1>
                     <p className='text-[11px] text-neutral-500'>
                        KR MARKET · {todayLabel}
                     </p>
                  </div>
               </div>
               <div className='flex shrink-0 items-center gap-1'>
                  <ThemeModeSelector value={themeMode} onChange={onThemeModeChange} />
                  <button
                     type='button'
                     onClick={handleLogout}
                     className='shrink-0 hover:bg-neutral-100 text-sm text-neutral-700 font-semibold py-2 px-2 rounded-sm transition duration-200 flex items-center gap-1'
                  >
                     <span className='hidden md:inline'>
                        {userInfo?.name}
                     </span>
                     <ArrowRightStartOnRectangleIcon className='h-5 w-5' />
                  </button>
               </div>
            </header>

            <main>
               <WatchlistSummary
                  watchlistSummary={watchlistSummary}
                  formatWon={formatWon}
                  formatSignedWon={formatSignedWon}
                  formatNumber={formatNumber}
                  getProfitLossColor={getProfitLossColor}
                  onOpenHistory={() => navigate('/asset-valuation-history')}
               />

               <div className='mb-6 flex items-baseline justify-between rounded-md border border-neutral-200 shadow-sm p-4 text-xs ' aria-label='시세 연결 정보'>
                  <div>
                     <p>
                        <span className='text-[10px] font-semibold tracking-wide text-neutral-400'>
                           DATA SOURCE
                        </span>
                        <span className='ml-2 font-semibold text-neutral-700'>
                           한국투자증권
                        </span>
                     </p>
                     <p className='mt-1 font-semibold text-neutral-700'>
                        {streamStatus}
                     </p>
                  </div>
                  <div>
                     <p className='text-[10px] font-semibold tracking-wide text-neutral-400'>
                        LAST UPDATED
                     </p>
                     <p className='mt-1 font-mono font-semibold text-neutral-700'>
                        {formatUpdateTime(lastUpdated)}
                     </p>
                  </div>
               </div>

               <div className='flex items-center justify-between border-b border-neutral-100 py-3'>
                  <h2 className='text-lg md:text-xl font-bold text-neutral-800'>
                     관심 종목 시세 요약
                  </h2>
                  <button type='button' onClick={() => navigate('/watchlist-details')} className='inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400'>
                     <ChartBarSquareIcon className='h-4 w-4' aria-hidden='true' />
                     관심 종목 시세 DETAILS
                  </button>
               </div>
               <div className='mb-6 overflow-hidden rounded-md border border-neutral-200 bg-white shadow-sm' aria-label='시장 요약'>
                  <div>
                     <table className='w-full table-fixed text-[10px] sm:text-xs'>
                        <thead className='bg-neutral-50 text-neutral-500'>
                           <tr>
                              <th className='px-1.5 py-2.5 text-left sm:px-3'>
                                 종목
                              </th>
                              <th className='hidden px-1.5 py-1.5 text-right sm:table-cell'>
                                 <span className='block'>
                                    매입단가
                                 </span>
                                 <span className='block truncate text-[10px] text-neutral-400'>
                                    보유수량
                                 </span>
                              </th>
                              <th className='px-1.5 py-1.5 text-right sm:px-3'>
                                 실시간 시세
                              </th>
                              <th className='px-1.5 py-1.5 text-right sm:px-3'>
                                 평가손익
                              </th>
                              <th className='px-1.5 py-1.5 text-right sm:px-3'>
                                 전일비손익
                              </th>
                           </tr>
                        </thead>
                        <tbody>
                           {['KOSPI', 'KOSDAQ'].map((name) => {
                              const index = indices[name];
                              const change = Number(index?.change);
                              const color = getProfitLossColor(change);
                              return (
                                 <tr key={name} className='border-t border-neutral-100'>
                                    <th className='px-1.5 py-1.5 text-left font-semibold text-neutral-700 sm:px-3'>
                                       {name}
                                    </th>
                                    <td className='px-1.5 py-1 text-right text-neutral-500 sm:hidden'>
                                       <span className='block truncate'>
                                          지수 {index ? formatNumber(index.price, 2) : '—'}
                                       </span>
                                       <span className={`block truncate text-[10px] ${color}`}>
                                          {index ? `${change > 0 ? '+' : ''}${formatNumber(change, 2)} (${change > 0 ? '+' : ''}${formatNumber(index.changeRate, 2)}%)` : '—'}
                                       </span>
                                    </td>
                                    <td colSpan='4' className='hidden px-3 py-1.5 text-right text-neutral-500 sm:table-cell'>
                                       종합지수 {index ? formatNumber(index.price, 2) : '—'}
                                       <span className={`ml-3 font-semibold tabular-nums ${color}`}>
                                          {index ? `${change > 0 ? '+' : ''}${formatNumber(change, 2)} (${change > 0 ? '+' : ''}${formatNumber(index.changeRate, 2)}%)` : '—'}
                                       </span>
                                    </td>
                                 </tr>
                              );
                           })}
                           {[...watchlist]
                              .sort((a, b) => {
                                 const groupOrder = { KOSPI: 0, KOSDAQ: 1 };
                                 return (groupOrder[a.group] ?? 2) - (groupOrder[b.group] ?? 2)
                                    || Number(a.sortOrder || 0) - Number(b.sortOrder || 0);
                              })
                              .map((stock, index) => {
                                 const quote = quotesByCode[stock.code];
                                 const price = Number(quote?.price);
                                 const previousClose = Number(quote?.previousClose);
                                 const quantity = Number(stock.quantity || 0);
                                 const cost = Number(stock.purchasePrice || 0) * quantity;
                                 const marketValue = price * quantity;
                                 const profit = quantity > 0 && Number.isFinite(price) ? marketValue - cost : NaN;
                                 const profitRate = cost > 0 && Number.isFinite(profit) ? profit / cost * 100 : NaN;
                                 const dayProfit = quantity > 0 && price > 0 && previousClose > 0 ? (price - previousClose) * quantity : NaN;
                                 const dayRate = price > 0 && previousClose > 0 ? (price - previousClose) / previousClose * 100 : NaN;
                                 const quoteColor = getProfitLossColor(Number(quote?.change));
                                 return (
                                    <tr key={stock.id} className={`border-t border-neutral-100 ${index % 2 === 0 ? 'bg-neutral-50/40' : 'bg-white'}`}>
                                       <th className='px-1.5 py-1 text-left font-medium text-neutral-700 sm:px-3'>
                                          <span className='block truncate'>
                                             {stock.name}
                                          </span>
                                       </th>
                                       <td className='hidden px-3 py-1.5 text-right tabular-nums text-neutral-600 sm:table-cell'>
                                          <span className='block truncate'>
                                             {stock.purchasePrice ? formatWon(stock.purchasePrice) : '—'}
                                          </span>
                                          <span className='block truncate text-[10px] text-neutral-400'>
                                             {formatNumber(quantity)}주
                                          </span>
                                       </td>
                                       <td className={`px-1.5 py-1.5 text-right tabular-nums sm:px-3 ${quoteColor}`}>
                                          <span className='block truncate'>
                                             {Number.isFinite(price) ? formatWon(price) : '—'}
                                          </span>
                                          <span className='block truncate text-[10px]'>
                                             {quote ? `(${Number(quote.changeRate) > 0 ? '+' : ''}${formatNumber(quote.changeRate, 2)}%)` : '—'}
                                          </span>
                                       </td>
                                       <td className={`px-1.5 py-1.5 text-right tabular-nums sm:px-3 ${getProfitLossColor(profit)}`}>
                                          <span className='block truncate'>
                                             {Number.isFinite(profit) ? formatSignedWon(profit) : '—'}
                                          </span>
                                          <span className='block truncate text-[10px]'>
                                             {Number.isFinite(profitRate) ? `(${profitRate > 0 ? '+' : ''}${formatNumber(profitRate, 2)}%)` : '—'}
                                          </span>
                                       </td>
                                       <td className={`px-1.5 py-1.5 text-right tabular-nums sm:px-3 ${getProfitLossColor(dayProfit)}`}>
                                          <span className='block truncate'>
                                             {Number.isFinite(dayProfit) ? formatSignedWon(dayProfit) : '—'}
                                          </span>
                                          <span className='block truncate text-[10px]'>
                                             {Number.isFinite(dayRate) ? `(${dayRate > 0 ? '+' : ''}${formatNumber(dayRate, 2)}%)` : '—'}
                                          </span>
                                       </td>
                                    </tr>
                                 );
                              })}
                        </tbody>
                     </table>
                  </div>
               </div>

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
               <span>
                  시세 정보는 투자 참고용이며 투자 판단의 책임은 이용자에게 있습니다.
               </span>
            </footer>
         </div>
      </div>
   );
};

export default DashboardPage;
