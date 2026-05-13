import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { format, isValid } from 'date-fns';
import { ko } from 'date-fns/locale';


const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const useByTraderData = () => {
   const [traders, setTraders] = useState([]);
   const [selectedTrader, setSelectedTrader] = useState('');
   const [stocks, setStocks] = useState([]);
   const [portfolioSummary, setPortfolioSummary] = useState({
      totalPurchaseAmount: 0,
      totalCurrentValue: 0,
      totalProfitLoss: 0,
      overallReturnRate: 0,
   });
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState('');
   const [successMessage, setSuccessMessage] = useState('');

   const [dataRefreshDate, setDataRefreshDate] = useState(''); // 백엔드에서 전송할 갱신 기준일자

   const [showStockModal, setShowStockModal] = useState(false);
   const [stockToEdit, setStockToEdit] = useState(null);
   const [showTraderModal, setShowTraderModal] = useState(false);
   const [traderToEdit, setTraderToEdit] = useState(null);

   // --- 유틸리티 함수 ---
   const formatNumber = useCallback((num) => {
      if (num === null || num === undefined) return '-';
      return num.toLocaleString('ko-KR');
   }, []);

   const getProfitLossColor = useCallback((value) => {
      if (value > 0) return 'text-red-600'; // 빨간색: 수익
      if (value < 0) return 'text-blue-600'; // 파란색: 손실
      return 'text-neutral-700';
   }, []);

   const formatDisplayDate = useCallback((isoString) => {
      if (!isoString) return '데이터 없음';
      const date = new Date(isoString);
      if (!isValid(date)) { // `isValid` 함수를 사용하여 유효성 검사
         console.warn('Invalid date string for formatting:', isoString);
         return '유효하지 않은 날짜';
      }
      return format(date, 'yyyy년MM월dd일', { locale: ko });
   }, []);

   // --- API 호출 및 핸들러 함수들 ---

   // 투자자 목록 불러오기 (GET /api/traders)
   const fetchTraders = useCallback(async () => {
      setError('');
      setSuccessMessage('');
      try {
         const userInfoString = localStorage.getItem('userInfo');
         const { token } = userInfoString ? JSON.parse(userInfoString) : null;
         if (!token) {
            window.location.href = '/';
            return;
         }
         const response = await axios.get(`${API_BASE_URL}/traders`, {
            headers: { Authorization: `Bearer ${token}` },
         });
         setTraders(response.data);
         const currentSelectedId = selectedTrader;

         if (response.data.length > 0) {
            if (currentSelectedId && response.data.some(t => t._id === currentSelectedId)) {
               setSelectedTrader(currentSelectedId);
            } else {
               setSelectedTrader(response.data[0]._id);
            }
         } else {
            setSelectedTrader('');
         }
      } catch (err) {
         console.error('투자자 목록 불러오기 실패:', err);
         setError(err.response?.data?.message || '투자자 목록을 불러오는 데 실패했습니다.');
      } finally {
         setLoading(false);
      }
   }, [selectedTrader]); // fet

   // 주식 데이터 불러오기 (GET /api/traders/:traderId/stocks, 초기 로드 및 CRUD 후 재로드 시 사용)
   const fetchStocks = useCallback(async (traderId) => {
      if (!traderId) {
         setStocks([]);
         setPortfolioSummary({
            totalPurchaseAmount: 0, totalCurrentValue: 0,
            totalProfitLoss: 0, overallReturnRate: 0,
         });
         setDataRefreshDate('');
         setLoading(false);
         return;
      }
      setLoading(true);
      setError('');
      setSuccessMessage('');
      try {
         const userInfoString = localStorage.getItem('userInfo');
         const { token } = userInfoString ? JSON.parse(userInfoString) : null;
         if (!token) {
            window.location.href = '/';
            return;
         }
         const response = await axios.get(`${API_BASE_URL}/traders/${traderId}/stocks`, {
               headers: { Authorization: `Bearer ${token}` },
         });
         setStocks(response.data.stocks);
         setPortfolioSummary(response.data.summary);
         setDataRefreshDate(response.data.dataRefreshDate || response.data.currentDate);
      } catch (err) {
         console.error('주식 데이터 불러오기 실패:', err);
         if (err.response && err.response.status === 401) {
            localStorage.removeItem('userInfo');
            window.location.href = '/';
         }
         setError(err.response?.data?.message || '주식 데이터를 불러오는 데 실패했습니다.');
         setStocks([]);
         setPortfolioSummary({
            totalPurchaseAmount: 0, totalCurrentValue: 0,
            totalProfitLoss: 0, overallReturnRate: 0,
         });
         setDataRefreshDate(''); // 에러 시 날짜도 초기화
      } finally {
         setLoading(false);
      }
   }, []);

   //
   const getTraderName = useCallback(() => {
      const trader = traders.find((t) => t._id === selectedTrader);
      return trader ? trader.name : '선택된 투자자 없음';
   }, [traders, selectedTrader]);

   //
   const handleSelectTrader = useCallback((traderId) => {
      setSelectedTrader(traderId);
      setError('');
      setSuccessMessage('');
   }, []);

   // 주식 데이터 갱신 (POST /api/traders/:traderId/stocks/refresh)
   const handleRefreshData = useCallback(async () => {
      if (!selectedTrader) {
         setError('데이터를 갱신할 투자자를 선택해주세요.');
         return;
      }
      setLoading(true);
      setError('');
      setSuccessMessage('');
      try {
         const userInfoString = localStorage.getItem('userInfo');
         const { token } = userInfoString ? JSON.parse(userInfoString) : null;
         const response = await axios.post(`${API_BASE_URL}/traders/${selectedTrader}/stocks/refresh`, {}, {
            headers: { Authorization: `Bearer ${token}` },
         });
         setSuccessMessage(response.data.message || '데이터가 성공적으로 갱신되었습니다.');
         setDataRefreshDate(response.data.dataRefreshDate); // 백엔드에서 전달받은 `targetDate`가 여기에 매핑
         await fetchStocks(selectedTrader); // 갱신 후, 최신 데이터 및 요약을 다시 불러옴
      } catch (err) {
         console.error('데이터 갱신 실패:', err);
         if (err.response && err.response.status === 401) {
            localStorage.removeItem('userInfo');
            window.location.href = '/';
         }
         setError(err.response?.data?.message || '데이터 갱신에 실패했습니다.');
      } finally {
         setLoading(false);
      }
   }, [selectedTrader, fetchStocks]);

   //
   const handleOpenAddTraderModal = useCallback(() => {
      setTraderToEdit(null);
      setShowTraderModal(true);
   }, []);

   //
   const handleOpenEditTraderModal = useCallback(() => {
      const trader = traders.find(t => t._id === selectedTrader);
      if (trader) {
         setTraderToEdit(trader);
         setShowTraderModal(true);
      } else {
         setError('수정할 투자자를 선택해주세요.');
      }
   }, [selectedTrader, traders]);

   //
   const handleCloseTraderModal = useCallback(() => {
      setShowTraderModal(false);
      setTraderToEdit(null);
      setError('');
      setSuccessMessage('');
   }, []);

   //
   const handleSaveTrader = useCallback(async (traderData) => {
      setError('');
      setSuccessMessage('');
      try {
         const userInfoString = localStorage.getItem('userInfo');
         const { token } = userInfoString ? JSON.parse(userInfoString) : null;
         let response;
         if (traderData._id) {
            response = await axios.put(`${API_BASE_URL}/traders/${traderData._id}`, traderData, {
               headers: { Authorization: `Bearer ${token}` },
            });
            setSuccessMessage('투자자 정보가 성공적으로 수정되었습니다.');
         } else {
            response = await axios.post(`${API_BASE_URL}/traders`, traderData, {
               headers: { Authorization: `Bearer ${token}` },
            });
            setSuccessMessage('새로운 투자자가 성공적으로 추가되었습니다.');
         }
         setShowTraderModal(false);
         await fetchTraders();
         if (!traderData._id && response.data._id) {
            setSelectedTrader(response.data._id);
         }
      } catch (err) {
         console.error('투자자 저장 실패:', err);
         setError(err.response?.data?.message || '투자자 저장에 실패했습니다.');
      }
   }, [fetchTraders]);

   //
   const handleDeleteTrader = useCallback(async () => {
      if (!selectedTrader) {
         setError('삭제할 투자자를 선택해주세요.');
         return;
      }
      if (window.confirm('정말로 이 투자자와 관련된 모든 데이터를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
         setError('');
         setSuccessMessage('');
         try {
            const userInfoString = localStorage.getItem('userInfo');
            const { token } = userInfoString ? JSON.parse(userInfoString) : null;
            await axios.delete(`${API_BASE_URL}/traders/${selectedTrader}`, {
               headers: { Authorization: `Bearer ${token}` },
            });
            setSuccessMessage('투자자가 성공적으로 삭제되었습니다.');
            setSelectedTrader('');
            await fetchTraders();
         } catch (err) {
            console.error('투자자 삭제 실패:', err);
            setError(err.response?.data?.message || '투자자 삭제에 실패했습니다.');
         }
      }
   }, [selectedTrader, fetchTraders]);
   //
   const handleOpenAddStockModal = useCallback(() => {
      if (!selectedTrader) {
         setError('주식을 추가할 투자자를 먼저 선택해주세요.');
         return;
      }
      setStockToEdit(null);
      setShowStockModal(true);
   }, [selectedTrader]);

   //
   const handleOpenEditStockModal = useCallback((stock) => {
      setStockToEdit(stock);
      setShowStockModal(true);
   }, []);

   //
   const handleCloseStockModal = useCallback(() => {
      setShowStockModal(false);
      setStockToEdit(null);
      setError('');
      setSuccessMessage('');
   }, []);

   //
   const handleSaveStock = useCallback(async (stockData) => {
      setError('');
      setSuccessMessage('');
      try {
         setLoading(true);
         const userInfoString = localStorage.getItem('userInfo');
         const { token } = userInfoString ? JSON.parse(userInfoString) : null;
         const traderId = selectedTrader;

         if (stockData._id) {
            // 주식 수정
            await axios.put(
               `${API_BASE_URL}/traders/${traderId}/stocks/${stockData._id}`,
               // 수정 시 필요한 필드만 보냅니다. marketType도 포함
               {
                  name: stockData.name,
                  code: stockData.code,
                  marketType: stockData.marketType, // marketType 추가
                  quantity: stockData.quantity,
                  purchaseAmount: stockData.purchaseAmount,
                  averagePrice: stockData.averagePrice,
                  // currentPrice 등은 백엔드에서 처리되므로 직접 보내지 않음
               },
               {
                  headers: { Authorization: `Bearer ${token}` },
               }
            );
            setSuccessMessage('주식이 성공적으로 수정되었습니다.');
         } else {
            // 주식 추가
            await axios.post(`${API_BASE_URL}/traders/${traderId}/stocks`,
               {
                  name: stockData.name,
                  code: stockData.code,
                  marketType: stockData.marketType,
                  quantity: stockData.quantity,
                  purchaseAmount: stockData.purchaseAmount,
                  averagePrice: stockData.averagePrice,
               },
               {
                  headers: { Authorization: `Bearer ${token}` },
               }
            );
            setSuccessMessage('주식이 성공적으로 추가되었습니다.');
         }

         handleCloseStockModal();
         fetchStocks(traderId); // 주식 목록 새로고침
         setError(null);

      } catch (err) {
            setLoading(false);
            const errorMessage = err.response && err.response.data && err.response.data.message
               ? err.response.data.message
               : '주식 저장/수정 실패: ' + err.message;
            setError(errorMessage);
            console.error('주식 저장/수정 실패:', err);
            setSuccessMessage('');
      }
   }, [selectedTrader, fetchStocks, handleCloseStockModal]);

   //
   const handleDeleteStock = useCallback(async (stockId) => {
      if (window.confirm('정말로 이 주식 종목을 삭제하시겠습니까?')) {
         setError('');
         setSuccessMessage('');
         try {
            const userInfoString = localStorage.getItem('userInfo');
            const { token } = userInfoString ? JSON.parse(userInfoString) : null;
            await axios.delete(`${API_BASE_URL}/traders/${selectedTrader}/stocks/${stockId}`, {
               headers: { Authorization: `Bearer ${token}` },
            });
            setSuccessMessage('주식이 성공적으로 삭제되었습니다.');
            await fetchStocks(selectedTrader);
         } catch (err) {
            console.error('주식 삭제 실패:', err);
            if (err.response && err.response.status === 401) {
               localStorage.removeItem('token');
               window.location.href = '/';
            }
            setError(err.response?.data?.message || '주식 삭제에 실패했습니다.');
         }
      }
   }, [selectedTrader, fetchStocks]);


   // --- useEffect hooks ---
   useEffect(() => {
      fetchTraders();
   }, [fetchTraders]);

   useEffect(() => {
      if (selectedTrader) {
         fetchStocks(selectedTrader);
      } else {
         setStocks([]);
         setPortfolioSummary({
            totalPurchaseAmount: 0,
            totalCurrentValue: 0,
            totalProfitLoss: 0,
            overallReturnRate: 0,
         });
         setDataRefreshDate(''); // 트레이더 미선택 시 날짜 정보 초기화
      }
   }, [selectedTrader, fetchStocks]);


   return {
      traders, selectedTrader, stocks, portfolioSummary,
      loading, error, successMessage, dataRefreshDate,
      showStockModal, stockToEdit, showTraderModal, traderToEdit,
      setSelectedTrader, setError, setSuccessMessage,

      formatNumber, getProfitLossColor, formatDisplayDate,
      getTraderName, handleSelectTrader, handleRefreshData,
      handleOpenAddTraderModal, handleOpenEditTraderModal, handleCloseTraderModal, handleSaveTrader, handleDeleteTrader,
      handleOpenAddStockModal, handleOpenEditStockModal, handleCloseStockModal, handleSaveStock, handleDeleteStock,
   };
}; 