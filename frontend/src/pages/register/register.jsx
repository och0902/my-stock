import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/config.js';
import { ThemeModeSelector } from '../../components/theme-mode-selector.jsx';

function RegisterPage({ themeMode, onThemeModeChange }) {
   const [name, setName] = useState('');
   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');
   const [confirmPassword, setConfirmPassword] = useState('');
   const [error, setError] = useState('');
   const [success, setSuccess] = useState('');
   const [submitting, setSubmitting] = useState(false);
   const navigate = useNavigate();

   const handleSubmit = async (e) => {
      e.preventDefault();
      setError('');
      setSuccess('');

      if (password !== confirmPassword) {
         setError('비밀번호가 일치하지 않습니다.');
         return;
      }
      if (password.length < 6) {
         setError('비밀번호는 최소 6자 이상이어야 합니다.');
         return;
      }
      if (name.trim().length < 2) {
         setError('이름은 최소 2자 이상이어야 합니다.');
         return;
      }

      setSubmitting(true);
      try {
         const { data } = await axios.post(`${API_BASE_URL}/users`, {
            name: name.trim(),
            email: email.trim(),
            password,
         });

         localStorage.setItem('userInfo', JSON.stringify(data));
         setSuccess('회원가입 성공! 대시보드로 이동합니다.');
         setTimeout(() => {
            navigate('/dashboard', { replace: true });
         }, 800);
      } catch (err) {
         setError(err.response?.data?.message || '회원가입 중 오류가 발생했습니다.');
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
            <h1 className='text-2xl font-bold text-neutral-800'>회원가입</h1>
         </div>
         <p className='text-xs text-neutral-500 mb-6'>My Stock 계정을 생성합니다</p>
         {error && <p className='text-red-500 text-sm mb-4 font-semibold'>{error}</p>}
         {success && <p className='text-emerald-600 text-sm mb-4 font-semibold'>{success}</p>}
         <form onSubmit={handleSubmit}>
            <div className='mb-4 text-left'>
               <label htmlFor='name' className='block text-neutral-700 text-sm font-bold mb-2'>이름</label>
               <input
                  type='text'
                  id='name'
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  autoComplete='name'
                  placeholder='이름을 입력하세요'
                  className='appearance-none border border-neutral-300 rounded-sm w-full py-3 px-4 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
               />
            </div>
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
            <div className='mb-4 text-left'>
               <label htmlFor='password' className='block text-neutral-700 text-sm font-bold mb-2'>비밀번호</label>
               <input
                  type='password'
                  id='password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete='new-password'
                  placeholder='비밀번호를 입력하세요 (최소 6자)'
                  className='appearance-none border border-neutral-300 rounded-sm w-full py-3 px-4 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
               />
            </div>
            <div className='mb-6 text-left'>
               <label htmlFor='confirmPassword' className='block text-neutral-700 text-sm font-bold mb-2'>비밀번호 확인</label>
               <input
                  type='password'
                  id='confirmPassword'
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete='new-password'
                  placeholder='비밀번호를 다시 입력하세요'
                  className='appearance-none border border-neutral-300 rounded-sm w-full py-3 px-4 text-xs text-neutral-700 mb-1 leading-tight focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:border-transparent'
               />
            </div>
            <button
               type='submit'
               disabled={submitting}
               className='bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-md w-full transition duration-200 ease-in-out'
            >
               {submitting ? '가입 처리 중...' : '회원가입'}
            </button>
            <p className='mt-6 text-xs text-neutral-600'>
               이미 계정이 있으신가요?{' '}
               <Link to='/' className='text-neutral-800 hover:underline font-semibold'>
                  로그인
               </Link>
            </p>
         </form>
      </div>
   );
}

export default RegisterPage;
