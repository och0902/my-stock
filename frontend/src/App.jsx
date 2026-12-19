import React from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate } from 'react-router-dom';

import LoginPage from './pages/login/login.jsx';
import RegisterPage from './pages/register/register.jsx';
import DashboardPage from './pages/dashboard/dashboard.jsx';
import { getStoredUserInfo } from './utils/config.js';

const ProtectedRoute = () => {
   const userInfo = getStoredUserInfo();
   const isLoggedIn = Boolean(userInfo?.token);

   if (!isLoggedIn) {
      return <Navigate to='/' replace />;
   }
   return <Outlet />;
};

const PublicOnlyRoute = ({ children }) => {
   const userInfo = getStoredUserInfo();
   const isLoggedIn = Boolean(userInfo?.token);

   if (isLoggedIn) {
      return <Navigate to='/dashboard' replace />;
   }
   return children;
};

function App() {
   return (
      <Router>
         <div className='min-h-screen flex items-center justify-center bg-neutral-50'>
            <Routes>
               {/* 공개 라우트 */}
               <Route
                  path='/'
                  element={
                     <PublicOnlyRoute>
                        <LoginPage />
                     </PublicOnlyRoute>
                  }
               />
               <Route
                  path='/register'
                  element={
                     <PublicOnlyRoute>
                        <RegisterPage />
                     </PublicOnlyRoute>
                  }
               />

               {/* 보호된 라우트 */}
               <Route element={<ProtectedRoute />}>
                  <Route path='/dashboard' element={<DashboardPage />} />
               </Route>

               {/* 일치하는 라우트가 없을 경우 */}
               <Route
                  path='*'
                  element={
                     <div className='text-center p-8'>
                        <p className='text-lg font-semibold text-neutral-700'>404: 페이지를 찾을 수 없습니다.</p>
                     </div>
                  }
               />
            </Routes>
         </div>
      </Router>
   );
}

export default App;
