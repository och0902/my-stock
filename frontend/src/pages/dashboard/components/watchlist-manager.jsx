import React from 'react';
import {
   ArrowDownIcon,
   ArrowUpIcon,
   ChevronDownIcon,
   PencilSquareIcon,
   TrashIcon,
} from '@heroicons/react/24/outline';

const GROUPS = ['KOSPI', 'KOSDAQ'];

export const WatchlistManager = ({
   watchlist,
   formValues,
   saving,
   isOpen,
   onToggleOpen,
   onFormChange,
   onSubmit,
   onReset,
   onEdit,
   onDelete,
   onMove,
   formatWon,
   formatNumber,
}) => {
   const isEditing = Boolean(formValues.id);

   return (
      <section aria-label='종목 관리' className='mb-8 rounded-md border border-neutral-200 bg-white shadow-sm overflow-hidden'>
         <button
            type='button'
            onClick={onToggleOpen}
            className='w-full flex items-center justify-between px-5 py-4 text-left hover:bg-neutral-50 transition duration-150'
         >
            <div>
               <h2 className='text-lg md:text-xl font-bold text-neutral-800'>종목 관리</h2>
               <span className='block text-xs text-neutral-500 mt-0.5'>관심 종목 추가 · 순서 이동 · 수정 · 삭제</span>
            </div>
            <ChevronDownIcon
               className={`h-5 w-5 text-neutral-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            />
         </button>

         {isOpen && (
            <div className='border-t border-neutral-200 p-5 bg-neutral-50/40'>
               <form onSubmit={onSubmit} className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 items-end'>
                  <label className='block text-xs font-semibold text-neutral-600'>
                     종목코드
                     <input
                        type='text'
                        value={formValues.code}
                        onChange={(e) => onFormChange('code', e.target.value)}
                        maxLength={6}
                        placeholder='예: 005930'
                        required
                        className='mt-1.5 h-10 w-full rounded-sm border border-neutral-300 bg-white px-3 text-xs text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
                     />
                  </label>
                  <label className='block text-xs font-semibold text-neutral-600'>
                     종목명
                     <input
                        type='text'
                        value={formValues.name}
                        onChange={(e) => onFormChange('name', e.target.value)}
                        maxLength={80}
                        placeholder='종목명'
                        required
                        className='mt-1.5 h-10 w-full rounded-sm border border-neutral-300 bg-white px-3 text-xs text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
                     />
                  </label>
                  <label className='block text-xs font-semibold text-neutral-600'>
                     구분
                     <select
                        value={formValues.type}
                        onChange={(e) => onFormChange('type', e.target.value)}
                        className='mt-1.5 h-10 w-full rounded-sm border border-neutral-300 bg-white px-3 text-xs text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
                     >
                        <option value='ETF'>ETF</option>
                        <option value='주식'>주식</option>
                     </select>
                  </label>
                  <label className='block text-xs font-semibold text-neutral-600'>
                     표시 그룹
                     <select
                        value={formValues.group}
                        onChange={(e) => onFormChange('group', e.target.value)}
                        className='mt-1.5 h-10 w-full rounded-sm border border-neutral-300 bg-white px-3 text-xs text-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
                     >
                        <option value='KOSPI'>KOSPI</option>
                        <option value='KOSDAQ'>KOSDAQ</option>
                     </select>
                  </label>
                  <label className='block text-xs font-semibold text-neutral-600'>
                     매입단가
                     <input
                        type='number'
                        min={0}
                        max={1000000000}
                        step={1}
                        value={formValues.purchasePrice}
                        onChange={(e) => onFormChange('purchasePrice', e.target.value)}
                        className='mt-1.5 h-10 w-full rounded-sm border border-neutral-300 bg-white px-3 text-xs text-neutral-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
                     />
                  </label>
                  <label className='block text-xs font-semibold text-neutral-600'>
                     보유수량
                     <input
                        type='number'
                        min={0}
                        max={1000000000}
                        step={1}
                        value={formValues.quantity}
                        onChange={(e) => onFormChange('quantity', e.target.value)}
                        className='mt-1.5 h-10 w-full rounded-sm border border-neutral-300 bg-white px-3 text-xs text-neutral-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
                     />
                  </label>
                  <div className='col-span-2 sm:col-span-3 lg:col-span-1 flex gap-2'>
                     <button
                        type='submit'
                        disabled={saving}
                        className='flex-1 lg:flex-none h-10 whitespace-nowrap rounded-md bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 px-4 text-xs font-semibold text-white transition duration-150'
                     >
                        {isEditing ? '수정 저장' : '종목 추가'}
                     </button>
                     {isEditing && (
                        <button
                           type='button'
                           onClick={onReset}
                           className='h-10 whitespace-nowrap rounded-md border border-neutral-300 bg-white hover:bg-neutral-100 px-3 text-xs font-semibold text-neutral-600 transition duration-150'
                        >
                           취소
                        </button>
                     )}
                  </div>
               </form>

               <div className='mt-6'>
                  <div className='flex items-center justify-between text-xs font-semibold text-neutral-500 mb-2'>
                     <span>등록 종목</span>
                     <span className='tabular-nums'>{watchlist.length}개</span>
                  </div>

                  {watchlist.length === 0 ? (
                     <p className='py-6 text-center text-xs text-neutral-500'>등록된 종목이 없습니다.</p>
                  ) : (
                     <div className='space-y-5'>
                        {GROUPS.map((group) => {
                           const members = watchlist.filter((item) => item.group === group);
                           if (!members.length) return null;

                           return (
                              <div key={group}>
                                 <h4 className='text-[11px] font-bold tracking-wider text-neutral-400 mb-1.5'>
                                    {group}
                                 </h4>
                                 <div className='divide-y divide-neutral-200 rounded-md border border-neutral-200 bg-white overflow-hidden'>
                                    {members.map((stock, idx) => (
                                       <div
                                          key={stock.id}
                                          className='flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-neutral-50 transition-colors'
                                       >
                                          <div className='min-w-0'>
                                             <p className='text-xs font-bold text-neutral-800 truncate'>{stock.name}</p>
                                             <p className='text-[11px] text-neutral-500 tabular-nums mt-0.5'>
                                                {stock.code} · {stock.type} ·
                                                <span className='block sm:ml-1 sm:inline'>
                                                   매입 {formatWon(stock.purchasePrice)} × {formatNumber(stock.quantity)}주
                                                </span>
                                             </p>
                                          </div>
                                          <div className='flex items-center gap-1 shrink-0'>
                                             <button
                                                type='button'
                                                onClick={() => onMove(stock.id, 'up')}
                                                disabled={idx === 0}
                                                aria-label={`${stock.name} 위로 이동`}
                                                className='p-1.5 rounded border border-transparent text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed'
                                             >
                                                <ArrowUpIcon className='h-3.5 w-3.5' />
                                             </button>
                                             <button
                                                type='button'
                                                onClick={() => onMove(stock.id, 'down')}
                                                disabled={idx === members.length - 1}
                                                aria-label={`${stock.name} 아래로 이동`}
                                                className='p-1.5 rounded border border-transparent text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed'
                                             >
                                                <ArrowDownIcon className='h-3.5 w-3.5' />
                                             </button>
                                             <button
                                                type='button'
                                                onClick={() => onEdit(stock)}
                                                aria-label={`${stock.name} 수정`}
                                                className='flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900'
                                             >
                                                <PencilSquareIcon className='h-3.5 w-3.5' />
                                                <span className='hidden sm:inline'>수정</span>
                                             </button>
                                             <button
                                                type='button'
                                                onClick={() => onDelete(stock)}
                                                aria-label={`${stock.name} 삭제`}
                                                className='flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-red-600 hover:bg-red-50'
                                             >
                                                <TrashIcon className='h-3.5 w-3.5' />
                                                <span className='hidden sm:inline'>삭제</span>
                                             </button>
                                          </div>
                                       </div>
                                    ))}
                                 </div>
                              </div>
                           );
                        })}
                     </div>
                  )}
               </div>
            </div>
         )}
      </section>
   );
};
