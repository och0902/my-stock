import React from 'react';
import { PlusIcon, PencilIcon, TrashIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

export const StockPortfolio = ({
   stocks, handleOpenEditStockModal,
   handleDeleteStock, formatNumber, getProfitLossColor,
}) => {

   const validStocks = stocks || [];

   return (
      <>
         {validStocks.length === 0 && (
            <p className='text-center text-neutral-500 text-sm py-8'>
               현재 등록 중인 주식이 없습니다. 주식을 추가 하세요.
            </p>
         )}

         {validStocks.length > 0 && (
            <div className='overflow-x-auto shadow-sm rounded-md'>
               <table className='min-w-full divide-y divide-neutral-200 overflow-hidden'>
                  <thead className='bg-neutral-50'>
                     <tr>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider'>종목명</th>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider hidden lg:block'>종목코드</th>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider'>수량</th>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider'>평균단가</th>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider hidden lg:block'>매입금액</th>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider'>현재단가</th>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider hidden lg:block'>평가금액</th>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider'>평가손익</th>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider'>수익률(%)</th>
                        <th scope='col' className='lg:px-4 py-4 text-center text-xs text-neutral-600 tracking-wider hidden lg:block'>관리</th>
                     </tr>
                  </thead>
                  <tbody className='bg-white divide-y divide-neutral-200'>
                     {stocks.map((stock) => (
                        <tr key={stock._id} className='hover:bg-neutral-50'>
                           <td className='lg:px-4 py-4 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600'>{stock.name}</td>
                           <td className='lg:px-4 py-4 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600 hidden lg:block'>{stock.code}</td>
                           <td className='lg:px-4 py-4 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600'>{formatNumber(stock.quantity)}</td>
                           <td className='lg:px-4 py-4 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600'>{formatNumber(stock.averagePrice)}</td>
                           <td className='lg:px-4 py-4 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600 hidden lg:block'>{formatNumber(stock.purchaseAmount)}</td>
                           <td className='lg:px-4 py-4 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600'>{formatNumber(stock.currentPrice)}</td>
                           <td className='lg:px-4 py-4 whitespace-nowrap text-xs md:text-sm text-center text-neutral-600 hidden lg:block'>{formatNumber(stock.currentValue)}</td>
                           <td className={`lg:px-4 py-4 whitespace-nowrap text-xs md:text-sm text-center font-semibold ${getProfitLossColor(stock.profitLoss)}`}>{formatNumber(stock.profitLoss)}</td>
                           <td className={`lg:px-4 py-4 whitespace-nowrap text-xs md:text-sm text-center font-semibold ${getProfitLossColor(stock.returnRate)}`}>
                              {typeof stock.returnRate === 'number' && !isNaN(stock.returnRate)
                                 ? `${stock.returnRate.toFixed(2)} %`
                                 : '-'}
                           </td>
                           <td className='py-4 whitespace-nowrap text-center space-x-1 hidden lg:block'>
                              <button
                                 onClick={() => handleOpenEditStockModal(stock)}
                                 className='hover:bg-neutral-200 text-neutral-700 font-semibold p-1 rounded-sm text-xs transition duration-300 ease-in-out'
                              >
                                 <PencilIcon className='h-5 w-5' />
                              </button>
                              <button
                                 onClick={() => handleDeleteStock(stock._id)}
                                 className='hover:bg-neutral-200 text-neutral-700 font-semibold p-1 rounded-sm text-xs transition duration-300 ease-in-out'
                              >
                                 <TrashIcon className='h-5 w-5' />
                              </button>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         )}
      </>
   );
}