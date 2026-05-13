import React, { useState, useEffect } from 'react';

export const StockFormModal = ({ show, onClose, onSave, stockToEdit }) => {
   const [name, setName] = useState('');
   const [code, setCode] = useState('');
   const [marketType, setMarketType] = useState('KOSPI'); // 새로 추가: 기본값 KOSPI
   const [quantity, setQuantity] = useState('');
   const [purchaseAmount, setPurchaseAmount] = useState('');
   const [averagePrice, setAveragePrice] = useState('');
   const [error, setError] = useState('');

   useEffect(() => {
      if (stockToEdit) {
         setName(stockToEdit.name || '');
         setCode(stockToEdit.code || '');
         setMarketType(stockToEdit.marketType || 'KOSPI'); // 수정 시 기존 값 로드
         setQuantity(stockToEdit.quantity || '');
         setPurchaseAmount(stockToEdit.purchaseAmount || '');
         setAveragePrice(stockToEdit.averagePrice || '');
      } else {
         setName('');
         setCode('');
         setMarketType('KOSPI'); // 주식 추가 시 기본값 KOSPI
         setQuantity('');
         setPurchaseAmount('');
         setAveragePrice('');
      }
      setError('');
   }, [stockToEdit, show]);

   const handleSubmit = (e) => {
      e.preventDefault();
      setError('');

      if (!name || !code || !marketType || !quantity || !purchaseAmount || !averagePrice) {
         setError('모든 필수 필드를 입력해주세요: 종목명, 종목코드, 시장 유형, 수량, 매입금액, 매입 평균단가.');
         return;
      }
      
      // marketType 유효성 검사 (프론트엔드에서 미리 검사)
      if (!['KOSPI', 'KOSDAQ'].includes(marketType)) {
         setError('유효하지 않은 시장 유형입니다. KOSPI 또는 KOSDAQ을 선택해주세요.');
         return;
      }

      const numQuantity = Number(quantity);
      const numPurchaseAmount = Number(purchaseAmount);
      const numAveragePrice = Number(averagePrice);

      if (isNaN(numQuantity) || numQuantity <= 0) {
         setError('수량은 0보다 큰 숫자여야 합니다.');
         return;
      }
      if (isNaN(numPurchaseAmount) || numPurchaseAmount <= 0) {
         setError('매입금액은 0보다 큰 숫자여야 합니다.');
         return;
      }
      if (isNaN(numAveragePrice) || numAveragePrice <= 0) {
         setError('매입 평균단가는 0보다 큰 숫자여야 합니다.');
         return;
      }

      onSave({
         _id: stockToEdit ? stockToEdit._id : null,
         name,
         code,
         marketType,
         quantity: numQuantity,
         purchaseAmount: numPurchaseAmount,
         averagePrice: numAveragePrice,
         currentPrice: stockToEdit?.currentPrice || 0,
         currentValue: stockToEdit?.currentValue || 0,
         profitLoss: stockToEdit?.profitLoss || 0,
         returnRate: stockToEdit?.returnRate || 0,
      });
   };

   if (!show) {
      return null;
   }

   return (
      <div className='fixed inset-0 bg-neutral-600 bg-opacity-75 flex justify-center items-center z-50'>
         <div className='bg-white p-8 rounded-md shadow-md max-w-md w-full relative'>
            <h2 className='text-2xl font-bold mb-6 text-neutral-800 text-center'>
               {stockToEdit ? '정보 수정' : '주식 추가'}
            </h2>
            {error && <p className='text-red-500 mb-4 text-center font-semibold'>{error}</p>}
            <form onSubmit={handleSubmit}>
               <div className='mb-4'>
                  <label htmlFor='stockName' className='block text-neutral-700 text-sm font-bold mb-2'>종목명</label>
                  <input
                     type='text'
                     id='stockName'
                     value={name}
                     onChange={(e) => setName(e.target.value)}
                     className='appearance-none border rounded-sm w-full py-2 px-3 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                     placeholder='예: 삼성전자'
                     required
                  />
               </div>
               <div className='mb-4'>
                  <label htmlFor='stockCode' className='block text-neutral-700 text-sm font-bold mb-2'>종목코드</label>
                  <input
                     type='text'
                     id='stockCode'
                     value={code}
                     onChange={(e) => setCode(e.target.value)}
                     className='appearance-none border rounded-sm w-full py-2 px-3 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                     placeholder='예: 005930'
                     required
                  />
               </div>
               {/* 새로 추가: 시장 유형 선택 */}
               <div className='mb-4'>
                  <label htmlFor='marketType' className='block text-neutral-700 text-sm font-bold mb-2'>시장 유형</label>
                  <select
                     id='marketType'
                     value={marketType}
                     onChange={(e) => setMarketType(e.target.value)}
                     className='appearance-none border rounded-sm w-full py-2 px-3 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                     required
                  >
                     <option value='KOSPI'>KOSPI (코스피)</option>
                     <option value='KOSDAQ'>KOSDAQ (코스닥)</option>
                  </select>
               </div>
               {/* 기존 수량, 매입금액, 매입 평균단가 필드 유지 */}
               <div className='mb-4'>
                  <label htmlFor='stockQuantity' className='block text-neutral-700 text-sm font-bold mb-2'>보유수량</label>
                  <input
                     type='number'
                     id='stockQuantity'
                     value={quantity}
                     onChange={(e) => setQuantity(e.target.value)}
                     className='appearance-none border rounded-sm w-full py-2 px-3 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                     placeholder='예: 10'
                     required
                     min='1'
                  />
               </div>
               <div className='mb-4'>
                  <label htmlFor='stockPurchaseAmount' className='block text-neutral-700 text-sm font-bold mb-2'>총 매입금액</label>
                  <input
                     type='number'
                     id='stockPurchaseAmount'
                     value={purchaseAmount}
                     onChange={(e) => setPurchaseAmount(e.target.value)}
                     className='appearance-none border rounded-sm w-full py-2 px-3 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                     placeholder='예: 500000'
                     required
                     min='1'
                  />
               </div>
               <div className='mb-6'>
                  <label htmlFor='stockAveragePrice' className='block text-neutral-700 text-sm font-bold mb-2'>매입 평균단가</label>
                  <input
                     type='number'
                     id='stockAveragePrice'
                     value={averagePrice}
                     onChange={(e) => setAveragePrice(e.target.value)}
                     className='appearance-none border rounded-sm w-full py-2 px-3 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                     placeholder='예: 50000'
                     required
                     min='1'
                  />
               </div>
               <div className='flex justify-end space-x-3'>
                  <button
                     type='submit'
                     className='bg-neutral-900 hover:bg-neutral-700 text-sm text-white font-semibold py-2 px-4 rounded transition duration-300 ease-in-out'
                  >
                     {stockToEdit ? '수정' : '추가'}
                  </button>
                  <button
                     type='button'
                     onClick={onClose}
                     className='bg-neutral-600 hover:bg-neutral-500 text-sm text-white font-semibold py-2 px-4 rounded-sm transition duration-300 ease-in-out'
                  >
                     취소
                  </button>
               </div>
            </form>
         </div>
      </div>
   );
};