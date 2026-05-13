import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function LoginPage() {
   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');
   const [error, setError] = useState('');
   const navigate = useNavigate();

   const handleSubmit = async (e) => {
      e.preventDefault();
      try {
         const { data } = await axios.post(`${API_BASE_URL}/users/login`, { email, password });
         if (data && data.token) {
            localStorage.setItem('userInfo', JSON.stringify(data));
            navigate('/by-trader');
         } else {
            setError('로그인 성공했으나 토큰이 없습니다. 백엔드 응답을 확인하세요.');
            console.error('Login response missing token:', data);
         }
      } catch (err) {
         setError(err.response?.data?.message || '로그인 실패: 서버 오류');
         console.error('로그인 에러:', err);
      }
   };

   return (
      <div className='w-full max-w-md p-8 bg-white rounded-md shadow-md text-center'>
         <h2 className='text-2xl font-bold text-neutral-800 mb-6'>로그인</h2>
         {error && <p className='text-red-500 mb-4 font-semibold'>{error}</p>}
         <form onSubmit={handleSubmit}>
            <div className='mb-4 text-left'>
               <label htmlFor='email' className='block text-neutral-700 text-sm font-bold mb-2'>이메일:</label>
               <input
                  type='email'
                  id='email'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder='이메일을 입력하세요'
                  className='appearance-none border rounded-sm w-full py-3 px-4 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
               />
            </div>
            <div className='mb-6 text-left'>
               <label htmlFor='password' className='block text-neutral-700 text-sm font-bold mb-2'>비밀번호:</label>
               <input
                  type='password'
                  id='password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder='비밀번호를 입력하세요'
                  className='appearance-none border rounded-sm w-full py-3 px-4 text-xs text-neutral-700 mb-3 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
               />
            </div>
            <button
               type='submit'
               className='bg-neutral-800 hover:bg-neutral-700 text-white font-bold py-3 px-4 rounded-md w-full transition duration-300 ease-in-out'
            >
               로그인
            </button>
            <p className='mt-6 text-xs text-neutral-600'>
               계정이 없으신가요? <Link to='/register' className='text-neutral-700 hover:underline font-semibold'>회원가입</Link>
            </p>
         </form>
      </div>
   );
}

export default LoginPage;