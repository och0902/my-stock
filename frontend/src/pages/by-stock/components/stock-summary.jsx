import React, { useState, useMemo } from 'react';
import { ChevronDownIcon, ChevronUpIcon, ArrowsUpDownIcon } from '@heroicons/react/20/solid';

export const StockSummary = ({
   overallStocks, formatNumber, getProfitLossColor, traders,
}) => {
   const validOverallStocks = overallStocks || [];
   const [expandedRows, setExpandedRows] = useState({});
   const [sortColumn, setSortColumn] = useState('name'); // 기본 정렬 컬럼: 종목명
   const [sortDirection, setSortDirection] = useState('asc'); // 기본 정렬 방향: 오름차순 (ascending)

   const getTraderNameById = (traderId) => {
      const trader = traders.find(t => t._id === traderId);
      return trader ? trader.name : '알 수 없음';
   };

   const toggleRow = (code) => {
      setExpandedRows(prev => ({
         ...prev,
         [code]: !prev[code],
      }));
   };

   // 정렬 핸들러
   const handleSort = (column) => {
      if (sortColumn === column) {
         // 같은 컬럼을 다시 클릭하면 정렬 방향 토글
         setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
         // 다른 컬럼 클릭 시 해당 컬럼으로 정렬, 방향은 기본 'asc'
         setSortColumn(column);
         setSortDirection('asc');
      }
   };

   // 정렬된 데이터를 계산하는 useMemo
   const sortedStocks = useMemo(() => {
      // 유효한 stocks 배열이 아니면 빈 배열 반환
      if (!validOverallStocks || validOverallStocks.length === 0) {
         return [];
      }

      const sortableStocks = [...validOverallStocks]; // 원본 배열 복사하여 정렬

      sortableStocks.sort((a, b) => {
         let aValue = a[sortColumn];
         let bValue = b[sortColumn];

         // 숫자형 데이터에 대한 처리 (문자열 비교 방지)
         if (['quantity', 'purchaseAmount', 'averagePrice', 'currentPrice', 'currentValue', 'profitLoss', 'returnRate'].includes(sortColumn)) {
            aValue = parseFloat(aValue);
            bValue = parseFloat(bValue);
         }

         if (aValue === undefined || aValue === null) aValue = ''; // undefined/null 값 처리
         if (bValue === undefined || bValue === null) bValue = '';

         if (aValue < bValue) {
            return sortDirection === 'asc' ? -1 : 1;
         }
         if (aValue > bValue) {
            return sortDirection === 'asc' ? 1 : -1;
         }
         return 0;
      });
      return sortableStocks;
   }, [validOverallStocks, sortColumn, sortDirection]); // 의존성 배열에 변경될 수 있는 상태 추가

   // 정렬 아이콘 렌더링
   const renderSortIcon = (column) => {
      if (sortColumn === column) {
         return sortDirection === 'asc' ? (
            <ChevronUpIcon className='h-4 w-4 ml-1 inline' />
         ) : (
            <ChevronDownIcon className='h-4 w-4 ml-1 inline' />
         );
      }
      return <ArrowsUpDownIcon className='h-4 w-4 ml-1 inline text-neutral-400' />; // 기본 아이콘
   };


   return (
      <>
         {sortedStocks.length === 0 && ( 
            <p className='text-center text-neutral-500 text-sm py-8'>
               현재 등록 중인 주식이 없습니다. 주식을 추가 하세요.
            </p>
         )}

         {sortedStocks.length > 0 && ( 
            <div className='overflow-x-auto shadow-sm rounded-md'>
               <table className='min-w-full divide-y divide-neutral-200 overflow-hidden'>
                  <thead className='bg-neutral-50'>
                     <tr>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider hidden lg:flex'></th>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider cursor-pointer hover:font-semibold' onClick={() => handleSort('name')}>
                           종목명{renderSortIcon('name')}
                        </th>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider cursor-pointer hover:font-semibold hidden lg:block' onClick={() => handleSort('code')}>
                           종목코드{renderSortIcon('code')}
                        </th>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider cursor-pointer hover:font-semibold' onClick={() => handleSort('quantity')}>
                           총수량{renderSortIcon('quantity')}
                        </th>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider cursor-pointer hover:font-semibold' onClick={() => handleSort('purchaseAmount')}>
                           총매수금액{renderSortIcon('purchaseAmount')}
                        </th>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider cursor-pointer hover:font-semibold hidden lg:block' onClick={() => handleSort('averagePrice')}>
                           평균단가{renderSortIcon('averagePrice')}
                        </th>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider cursor-pointer hover:font-semibold' onClick={() => handleSort('currentPrice')}>
                           현재가{renderSortIcon('currentPrice')}
                        </th>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider cursor-pointer hover:font-semibold hidden lg:block' onClick={() => handleSort('currentValue')}>
                           현재가치{renderSortIcon('currentValue')}
                        </th>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider cursor-pointer hover:font-semibold' onClick={() => handleSort('profitLoss')}>
                           손익{renderSortIcon('profitLoss')}
                        </th>
                        <th className='lg:px-4 py-3 text-center text-xs text-neutral-600 uppercase tracking-wider cursor-pointer hover:font-semibold' onClick={() => handleSort('returnRate')}>
                           수익률(%){renderSortIcon('returnRate')}
                        </th>
                     </tr>
                  </thead>
                  <tbody className='divide-y divide-neutral-200'>
                     {sortedStocks.map((stock) => (
                        <React.Fragment key={stock.code}>
                           <tr className='hover:bg-neutral-50 cursor-pointer' onClick={() => toggleRow(stock.code)}>
                              <td className='px-2 py-3 text-center w-8 hidden lg:flex'>
                                 {stock.traderHoldings.length > 0 && (
                                    expandedRows[stock.code] ? (
                                       <ChevronUpIcon className='h-5 w-5 text-neutral-500 mx-auto' />
                                    ) : (
                                       <ChevronDownIcon className='h-5 w-5 text-neutral-500 mx-auto' />
                                    )
                                 )}
                              </td>
                              <td className='lg:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600'>{stock.name}</td>
                              <td className='lg:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600 hidden lg:block'>{stock.code}</td>
                              <td className='lg:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600'>{formatNumber(stock.quantity)}</td>
                              <td className='lg:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600'>{formatNumber(stock.purchaseAmount)}</td>
                              <td className='lg:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600 hidden lg:block'>{formatNumber(stock.averagePrice)}</td>
                              <td className='lg:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600'>{formatNumber(stock.currentPrice)}</td>
                              <td className='lg:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600 hidden lg:block'>{formatNumber(stock.currentValue)}</td>
                              <td className={`lg:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-center font-semibold ${getProfitLossColor(stock.profitLoss)}`}>{formatNumber(stock.profitLoss)}</td>
                              <td className={`lg:px-4 py-3 whitespace-nowrap text-xs md:text-sm text-center font-semibold ${getProfitLossColor(stock.returnRate)}`}>{formatNumber(stock.returnRate)}%</td>
                           </tr>

                           {/* 트레이더별 상세 정보 행 (확장 시) */}
                           {expandedRows[stock.code] && stock.traderHoldings.length > 0 && (
                              <tr className='rounded-sm'>
                                 <td colSpan='10' className='p-0 border-b border-neutral-200'>
                                    <div className='p-3'>
                                       <div className='overflow-x-auto'>
                                          <table className='min-w-full text-xs rounded-md shadow-sm mb-2'>
                                             <thead className='bg-neutral-50'>
                                                <tr>
                                                   <th className='lg:px-4 py-2 text-center text-neutral-600 uppercase tracking-wider'>투자자</th>
                                                   <th className='lg:px-4 py-2 text-center text-neutral-600 uppercase tracking-wider'>수량</th>
                                                   <th className='lg:px-4 py-2 text-center text-neutral-600 uppercase tracking-wider hidden lg:block'>총 매수금액</th>
                                                   <th className='lg:px-4 py-2 text-center text-neutral-600 uppercase tracking-wider'>평균단가</th>
                                                   <th className='lg:px-4 py-2 text-center text-neutral-600 uppercase tracking-wider'>현재가</th>
                                                   <th className='lg:px-4 py-2 text-center text-neutral-600 uppercase tracking-wider'>수익률</th>
                                                </tr>
                                             </thead>
                                             <tbody className='divide-y divide-neutral-200'>
                                                {stock.traderHoldings.map((holding, index) => (
                                                   <tr key={`${stock.code}-detail-${holding.traderId}-${index}`} className='hover:bg-neutral-50'>
                                                      <td className='lg:px-4 py-2 whitespace-nowrap text-center text-neutral-800'>{getTraderNameById(holding.traderId)}</td>
                                                      <td className='lg:px-4 py-2 whitespace-nowrap text-center text-neutral-600'>{formatNumber(holding.quantity)}</td>
                                                      <td className='lg:px-4 py-2 whitespace-nowrap text-center text-neutral-600 hidden lg:block'>{formatNumber(holding.purchaseAmount)}</td>
                                                      <td className='lg:px-4 py-2 whitespace-nowrap text-center text-neutral-600'>{formatNumber(holding.averagePrice)}</td>
                                                      <td className='lg:px-4 py-2 whitespace-nowrap text-center text-neutral-600'>{formatNumber(stock.currentPrice)}</td>
                                                      <td className={`lg:px-4 py-2 whitespace-nowrap text-center text-neutral-600 font-semibold ${getProfitLossColor(stock.currentPrice/holding.averagePrice-1)}`}>{formatNumber((stock.currentPrice/holding.averagePrice-1)*100)}%</td>
                                                   </tr>
                                                ))}
                                             </tbody>
                                          </table>
                                       </div>
                                    </div>
                                 </td>
                              </tr>
                           )}
                        </React.Fragment>
                     ))}
                  </tbody>
               </table>
            </div>
         )}
      </>
   );
}