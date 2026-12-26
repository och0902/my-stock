import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate } from 'react-router-dom';

import LoginPage from './pages/login/login.jsx';
import RegisterPage from './pages/register/register.jsx';
import DashboardPage from './pages/dashboard/dashboard.jsx';
import { AssetValuationHistory } from './pages/dashboard/components/asset-valuation-history.jsx';
import { WatchlistDetails } from './pages/dashboard/components/watchlist-details.jsx';
import { getStoredUserInfo } from './utils/config.js';

const THEME_STORAGE_KEY = 'my-stock-theme';
const VALID_THEMES = new Set(['light', 'dark']);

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
   const [themeMode, setThemeMode] = useState(() => {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return VALID_THEMES.has(stored) ? stored : 'light';
   });

   useEffect(() => {
      document.documentElement.dataset.theme = themeMode;
   }, [themeMode]);

   const handleThemeChange = (nextTheme) => {
      if (!VALID_THEMES.has(nextTheme)) return;
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      setThemeMode(nextTheme);
   };

   return (
      <Router>
         <div className='min-h-screen flex items-center justify-center bg-neutral-50'>
            <Routes>
               {/* 공개 라우트 */}
               <Route
                  path='/'
                  element={
                     <PublicOnlyRoute>
                        <LoginPage themeMode={themeMode} onThemeModeChange={handleThemeChange} />
                     </PublicOnlyRoute>
                  }
               />
               <Route
                  path='/register'
                  element={
                     <PublicOnlyRoute>
                        <RegisterPage themeMode={themeMode} onThemeModeChange={handleThemeChange} />
                     </PublicOnlyRoute>
                  }
               />

               {/* 보호된 라우트 */}
               <Route element={<ProtectedRoute />}>
                  <Route path='/dashboard' element={<DashboardPage themeMode={themeMode} onThemeModeChange={handleThemeChange} />} />
                  <Route path='/asset-valuation-history' element={<AssetValuationHistory />} />
                  <Route path='/watchlist-details' element={<WatchlistDetails />} />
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
