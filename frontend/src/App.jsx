import React from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate } from 'react-router-dom';

import LoginPage from './pages/login/login.jsx';
import RegisterPage from './pages/register/register.jsx';
import ByTraderPage from './pages/by-trader/by-trader.jsx';
import ByStockPage from './pages/by-stock/by-stock.jsx';

const ProtectedRoute = ({ children }) => {
	const userInfoString = localStorage.getItem('userInfo');
   const userInfo = userInfoString ? JSON.parse(userInfoString) : null;
	const isLoggedIn = userInfo.token ? true : false;

   if (!isLoggedIn) {
      return <Navigate to='/' replace />; 
   }
   return children ? children : <Outlet />;
};

function App() {
	return (
		<Router>
			<div className='min-h-screen flex items-center justify-center md:bg-neutral-50'>
				<Routes>
					{/* 공개 라우트 */}
					<Route path='/' element={<LoginPage />} />
					<Route path='/register' element={<RegisterPage />} />

					{/* 보호된 라우트 그룹 */}
					<Route element={<ProtectedRoute />}>
						<Route path='/by-trader' element={<ByTraderPage />} />
						<Route path='/by-stock' element={<ByStockPage />} />
					</Route>

					{/* 일치하는 라우트가 없을 경우 */}
					<Route path='*' element={<div>404: 페이지를 찾을 수 없습니다.</div>} />
				</Routes>
			</div>
		</Router>
	);
}

export default App;