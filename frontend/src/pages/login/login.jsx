import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/config.js';
import { ThemeModeSelector } from '../../components/theme-mode-selector.jsx';

function LoginPage({ themeMode, onThemeModeChange }) {
   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');
   const [error, setError] = useState('');
   const [submitting, setSubmitting] = useState(false);
   const navigate = useNavigate();

   const handleSubmit = async (e) => {
      e.preventDefault();
      setError('');
      setSubmitting(true);

      try {
         const { data } = await axios.post(`${API_BASE_URL}/users/login`, { email, password });
         if (data && data.token) {
            localStorage.setItem('userInfo', JSON.stringify(data));
            navigate('/dashboard', { replace: true });
         } else {
            setError('로그인 성공했으나 토큰이 없습니다. 백엔드 응답을 확인하세요.');
         }
      } catch (err) {
         setError(err.response?.data?.message || '로그인 실패: 서버 오류');
      } finally {
         setSubmitting(false);
      }
   };

   return (
      <div className='w-full max-w-md mx-4 p-8 bg-white rounded-md shadow-md text-center border border-neutral-100'>
         <div className='mb-3 flex justify-end'>
            <ThemeModeSelector value={themeMode} onChange={onThemeModeChange} />
         </div>
         <div className='flex items-center justify-center gap-2 mb-2'>
            <img src='/ystory52-logo.svg' className='w-8 h-8' alt='ystory52 logo' />
            <h1 className='text-2xl font-bold text-neutral-800'>My Stock</h1>
         </div>
         <p className='text-xs text-neutral-500 mb-6'>YStory52 금융자본 투자현황</p>
         {error && <p className='text-red-500 text-sm mb-4 font-semibold'>{error}</p>}
         <form onSubmit={handleSubmit}>
            <div className='mb-4 text-left'>
               <label htmlFor='email' className='block text-neutral-700 text-sm font-bold mb-2'>이메일</label>
               <input
                  type='email'
                  id='email'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete='email'
                  placeholder='이메일을 입력하세요'
                  className='appearance-none border border-neutral-300 rounded-sm w-full py-3 px-4 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
               />
            </div>
            <div className='mb-6 text-left'>
               <label htmlFor='password' className='block text-neutral-700 text-sm font-bold mb-2'>비밀번호</label>
               <input
                  type='password'
                  id='password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete='current-password'
                  placeholder='비밀번호를 입력하세요'
                  className='appearance-none border border-neutral-300 rounded-sm w-full py-3 px-4 text-xs text-neutral-700 mb-1 leading-tight focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
               />
            </div>
            <button
               type='submit'
               disabled={submitting}
               className='bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-md w-full transition duration-200 ease-in-out'
            >
               {submitting ? '로그인 중...' : '로그인'}
            </button>
            <p className='mt-6 text-xs text-neutral-600'>
               계정이 없으신가요?{' '}
               <Link to='/register' className='text-neutral-800 hover:underline font-semibold'>
                  회원가입
               </Link>
            </p>
         </form>
      </div>
   );
}

export default LoginPage;
