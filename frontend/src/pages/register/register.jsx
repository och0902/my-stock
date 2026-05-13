import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function RegisterPage() {
   const [name, setName] = useState('');
   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');
   const [confirmPassword, setConfirmPassword] = useState('');
   const [error, setError] = useState('');
   const [success, setSuccess] = useState('');
   const navigate = useNavigate();

   const handleSubmit = async (e) => {
      e.preventDefault();

      if (password !== confirmPassword) {
         setError('비밀번호가 일치하지 않습니다.');
         return;
      }
      if (password.length < 6) {
         setError('비밀번호는 최소 6자 이상이어야 합니다.');
         return;
      }
      if (name.length < 3) {
         setError('이름(아이디)은 최소 3자 이상이어야 합니다.');
         return;
      }

      try {
         const { data } = await axios.post(`${API_BASE_URL}/users`, {
            name,
            email,
            password,
         });

         localStorage.setItem('userInfo', JSON.stringify(data));
         setSuccess('회원가입 성공! 로그인 화면으로 이동합니다');
         setError('');
         setTimeout(() => {
            navigate('/');
         }, 2000);

      } catch (err) {
         setError(err.response?.data?.message || '회원가입 중 오류가 발생했습니다.');
         setSuccess('');
         console.error('회원가입 에러:', err);
      }
   };

   return (
      <div className='w-full max-w-md p-8 bg-white rounded-md shadow-md text-center'>
         <h2 className='text-2xl font-bold text-neutral-800 mb-6'>회원가입</h2>
         {error && <p className='text-red-500 mb-4'>{error}</p>}
         {success && <p className='text-emerald-500 mb-4'>{success}</p>}
         <form onSubmit={handleSubmit}>
            <div className='mb-4 text-left'>
               <label htmlFor='name' className='block text-neutral-700 text-sm font-bold mb-2'>이름:</label>
               <input
                  type='text'
                  id='name'
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength='3'
                  placeholder='이름을 입력하세요'
                  className='appearance-none border rounded-sm w-full py-3 px-4 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
               />
            </div>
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
            <div className='mb-4 text-left'>
               <label htmlFor='password' className='block text-neutral-700 text-sm font-bold mb-2'>비밀번호:</label>
               <input
                  type='password'
                  id='password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength='6'
                  placeholder='비밀번호를 입력하세요 (최소 6자)'
                  className='appearance-none border rounded-sm w-full py-3 px-4 text-xs text-neutral-700 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
               />
            </div>
            <div className='mb-6 text-left'>
               <label htmlFor='confirmPassword' className='block text-neutral-700 text-sm font-bold mb-2'>비밀번호 확인:</label>
               <input
                  type='password'
                  id='confirmPassword'
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder='비밀번호를 다시 입력하세요'
                  className='appearance-none border rounded-sm w-full py-3 px-4 text-xs text-neutral-700 mb-3 leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
               />
            </div>
            <button
               type='submit'
               className='bg-neutral-800 hover:bg-neutral-700 text-white font-bold py-3 px-4 rounded-md w-full transition duration-300 ease-in-out'
            >
               회원가입
            </button>
            <p className='mt-6 text-xs text-neutral-600'>
               이미 계정이 있으신가요? <Link to='/' className='text-neutral-700 hover:underline font-semibold'>로그인</Link>
            </p>
         </form>
      </div>
   );
}

export default RegisterPage;