import React, { useState, useEffect } from 'react';

export const TraderFormModal = ({ show, onClose, onSave, traderToEdit }) => {
   const [name, setName] = useState('');
   const [description, setDescription] = useState('');
   const [error, setError] = useState('');

   useEffect(() => {
      if (traderToEdit) {
         setName(traderToEdit.name);
         setDescription(traderToEdit.description || ''); // description이 없을 경우 빈 문자열
      } else {
         setName('');
         setDescription('');
      }
      setError(''); // 모달 열릴 때 에러 초기화
   }, [traderToEdit, show]); // `show` prop이 변경될 때도 useEffect 실행

   const handleSubmit = (e) => {
      e.preventDefault();

      if (!name) {
         setError('투자자 이름을 입력해주세요.');
         return;
      }

      onSave({
         _id: traderToEdit ? traderToEdit._id : null,
         name,
         description,
      });
   };

   if (!show) {
      return null;
   }

   return (
      // 모달 오버레이: fixed, 전체 화면, 배경 어둡게, z-index 높게
      <div className='fixed inset-0 bg-neutral-600 bg-opacity-75 flex justify-center items-center z-50'>
         {/* 모달 컨텐츠: 흰색 배경, 둥근 모서리, 그림자, 패딩, 최대 너비 */}
         <div className='bg-white p-8 rounded-md shadow-md max-w-sm w-full relative'>
            <h2 className='text-2xl font-bold mb-6 text-neutral-800 text-center'>
               {traderToEdit ? '투자자 정보 수정' : '투자자 추가'}
            </h2>
            {error && <p className='text-red-500 mb-4 text-center font-semibold'>{error}</p>}
            <form onSubmit={handleSubmit}>
               <div className='mb-4'>
                  <label htmlFor='traderName' className='block text-neutral-700 text-sm font-bold mb-2'>투자자 이름</label>
                  <input
                     type='text'
                     id='traderName'
                     value={name}
                     onChange={(e) => setName(e.target.value)}
                     className='appearance-none border rounded-sm w-full py-2 px-3 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                     placeholder='예: 홍길동'
                     required
                  />
               </div>
               <div className='mb-6'>
                  <label htmlFor='traderDescription' className='block text-neutral-700 text-sm font-bold mb-2'>설명 (선택 사항)</label>
                  <textarea
                     id='traderDescription'
                     value={description}
                     onChange={(e) => setDescription(e.target.value)}
                     className='appearance-none border rounded-sm w-full py-2 px-3 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent h-24 resize-none'
                     placeholder='예: 저평가 가치주 투자'
                  ></textarea>
               </div>
               <div className='flex justify-end space-x-3'>
                  <button
                     type='submit'
                     className='bg-neutral-900 hover:bg-neutral-700 text-sm text-white font-semibold py-2 px-4 rounded-sm transition duration-300 ease-in-out'
                  >
                     {traderToEdit ? '수정' : '추가'}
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