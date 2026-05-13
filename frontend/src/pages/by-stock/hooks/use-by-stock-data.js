import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { format, isValid } from 'date-fns';
import { ko } from 'date-fns/locale';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const useByStockData = () => {
   const [traders, setTraders] = useState([]);
   const [overallStocks, setOverallStocks] = useState([]);
   const [overallPortfolioSummary, setOverallPortfolioSummary] = useState({
      totalPurchaseAmount: 0,
      totalCurrentValue: 0,
      totalProfitLoss: 0,
      overallReturnRate: 0,
   });
   const [loading, setLoading] = useState(true);
   const [successMessage, setSuccessMessage] = useState('');
   const [error, setError] = useState('');
   const [dataRefreshDate, setDataRefreshDate] = useState('');

   // --- 유틸리티 함수 ---
   const formatNumber = useCallback((num) => {
      if (num === null || num === undefined) return '-';
      return num.toLocaleString('ko-KR');
   }, []);

   const getProfitLossColor = useCallback((value) => {
      if (value > 0) return 'text-red-600'; // 빨간색: 수익
      if (value < 0) return 'text-blue-700'; // 파란색: 손실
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
      } catch (err) {
         console.error('투자자 목록 불러오기 실패 (OverallPortfolio):', err);
      }
   }, []);

   // 전체 주식 데이터 불러오기 (GET /api/stocks/all)
   const fetchOverallStocks = useCallback(async () => {
      setLoading(true);
      setError('');
      try {
         const userInfoString = localStorage.getItem('userInfo');
         const { token } = userInfoString ? JSON.parse(userInfoString) : null;
         if (!token) {
            window.location.href = '/';
            return;
         }
         const response = await axios.get(`${API_BASE_URL}/stocks/all`, {
            headers: { Authorization: `Bearer ${token}` },
         });

         const allStocks = response.data.stocks;
         const summary = response.data.summary;
         const fetchedDate = response.data.dataRefreshDate;

         // 종목별 합산 및 트레이더별 상세 정보 저장 로직
         const aggregatedStocks = allStocks.reduce((acc, stock) => {
            if (!acc[stock.code]) {
               acc[stock.code] = {
                  _id: stock.code,
                  name: stock.name,
                  code: stock.code,
                  quantity: 0,
                  purchaseAmount: 0,
                  averagePrice: 0,
                  currentPrice: stock.currentPrice,
                  currentValue: 0,
                  profitLoss: 0,
                  returnRate: 0,
                  traderHoldings: [], // <--- 변경: 각 트레이더의 보유 상세 정보를 담을 배열
               };
            }
            const existing = acc[stock.code];

            // 전체 종목 합산
            existing.quantity += stock.quantity;
            existing.purchaseAmount += stock.purchaseAmount;
            existing.averagePrice = existing.quantity > 0
               ? existing.purchaseAmount / existing.quantity
               : 0;

            existing.currentValue = stock.currentPrice * existing.quantity;
            existing.profitLoss = existing.currentValue - existing.purchaseAmount;
            existing.returnRate = existing.purchaseAmount > 0
               ? (existing.profitLoss / existing.purchaseAmount) * 100
               : 0;

            existing.traderHoldings.push({
               traderId: stock.trader.toString(),
               quantity: stock.quantity,
               purchaseAmount: stock.purchaseAmount,
               averagePrice: stock.averagePrice,
            });

            return acc;
         }, {});

         setOverallStocks(Object.values(aggregatedStocks));
         setOverallPortfolioSummary(summary);
         setDataRefreshDate(fetchedDate);

      } catch (err) {
         console.error('전체 주식 데이터 불러오기 실패:', err);
         if (err.response && err.response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/';
         }
         setError(err.response?.data?.message || '전체 주식 데이터를 불러오는 데 실패했습니다.');
         setOverallStocks([]);
         setOverallPortfolioSummary({
            totalPurchaseAmount: 0,
            totalCurrentValue: 0,
            totalProfitLoss: 0,
            overallReturnRate: 0,
         });
         setDataRefreshDate('');
      } finally {
         setLoading(false);
      }
   }, []);

   // 주식 전체 데이터 갱신 (POST /api/stocks/refresh-all)
   const handleRefreshAllData = useCallback(async () => {
      setLoading(true);
      setError('');
      try {
         const userInfoString = localStorage.getItem('userInfo');
         const { token } = userInfoString ? JSON.parse(userInfoString) : null;
         const response = await axios.post(`${API_BASE_URL}/stocks/refresh-all`, {}, {
            headers: { Authorization: `Bearer ${token}` },
         });
         setDataRefreshDate(response.data.dataRefreshDate);
         setSuccessMessage('모든 주식 데이터가 성공적으로 갱신되었습니다.');
         await fetchOverallStocks();
      } catch (err) {
         console.error('전체 데이터 갱신 실패:', err);
         if (err.response && err.response.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/';
         }
         setError(err.response?.data?.message || '전체 데이터 갱신에 실패했습니다.');
      } finally {
         setLoading(false);
      }
   }, [fetchOverallStocks]);

   useEffect(() => {
      fetchTraders();
      fetchOverallStocks();
   }, [fetchTraders, fetchOverallStocks]);

   return {
      traders, overallStocks, overallPortfolioSummary,
      loading, successMessage, error, dataRefreshDate, 

      formatNumber, getProfitLossColor, formatDisplayDate,
      handleRefreshAllData,
   };
};


