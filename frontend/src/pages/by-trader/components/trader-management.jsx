import React from 'react';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';

export const TraderManagement = ({
   traders, selectedTrader, setSelectedTrader, 
   handleOpenAddTraderModal, handleOpenEditTraderModal, handleDeleteTrader,
}) => {
   return (
      <div className='bg-neutral-50 px-2 md:px-4 py-4 rounded-md shadow-sm mb-6 flex justify-between items-center gap-4'>
         <div className='flex items-center gap-x-2'>
            <label htmlFor='trader-select' className='hidden md:block text-sm font-semibold text-neutral-700'>
               현재투자자
            </label>
            <select
               id='trader-select'
               value={selectedTrader}
               onChange={setSelectedTrader} // 상위 컴포넌트에서 이미 setError/setSuccessMessage 처리됨
               className='p-2 border border-neutral-300 rounded-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer'
            >
               {traders.length === 0 && <option value=''>등록된 투자자 없음</option>}
               {traders.map((trader) => (
                  <option key={trader._id} value={trader._id}>
                        {trader.name}
                  </option>
               ))}
            </select>
         </div>
         <div className='flex items-center space-x-1 flex-wrap'>
            <span className='hidden md:block text-sm text-neutral-700 font-semibold'>투자자관리</span>
            <button
               onClick={handleOpenAddTraderModal}
               className='bg-white hover:bg-neutral-200 text-sm text-neutral-700 font-semibold p-2 border-[1px] rounded-sm transition duration-300 ease-in-out'
            >
               <PlusIcon className='h-5 w-5' />
            </button>
            <button
               onClick={handleOpenEditTraderModal}
               disabled={!selectedTrader}
               className={`bg-white hover:bg-neutral-200 text-sm text-neutral-700 font-semibold p-2 border-[1px] rounded-sm transition duration-300 ease-in-out ${!selectedTrader ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
               <PencilIcon className='h-5 w-5' />
            </button>
            <button
               onClick={handleDeleteTrader}
               disabled={!selectedTrader}
               className={`bg-white hover:bg-neutral-200 text-sm text-neutral-700 font-semibold p-2 border-[1px] rounded-sm transition duration-300 ease-in-out ${!selectedTrader ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
               <TrashIcon className='h-5 w-5' />
            </button>
         </div>
      </div>
   );
}
