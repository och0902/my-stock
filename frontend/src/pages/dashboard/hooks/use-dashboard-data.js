import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
   API_BASE_URL,
   clearStoredUserInfo,
   getStoredUserInfo,
   getWebSocketUrl,
} from '../../../utils/config.js';

const EMPTY_FORM = {
   id: '',
   code: '',
   name: '',
   type: 'ETF',
   group: 'KOSPI',
   purchasePrice: '0',
   quantity: '0',
};

export const useDashboardData = () => {
   const navigate = useNavigate();
   const [watchlist, setWatchlist] = useState([]);
   const [quotesByCode, setQuotesByCode] = useState({});
   const [indices, setIndices] = useState({});
   const [lastUpdated, setLastUpdated] = useState('');
   const [streamStatus, setStreamStatus] = useState('연결 중');
   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [notice, setNotice] = useState(null); // { message, kind: 'error' | 'success' | 'info' }
   const [formValues, setFormValues] = useState(EMPTY_FORM);
   const [managerOpen, setManagerOpen] = useState(false);

   const socketRef = useRef(null);
   const reconnectTimerRef = useRef(null);
   const unmountedRef = useRef(false);

   const userInfo = useMemo(() => getStoredUserInfo(), []);

   const handleUnauthorized = useCallback(() => {
      clearStoredUserInfo();
      navigate('/', { replace: true });
   }, [navigate]);

   const getAuthHeaders = useCallback(() => {
      const current = getStoredUserInfo();
      if (!current?.token) {
         handleUnauthorized();
         return null;
      }
      return { Authorization: `Bearer ${current.token}` };
   }, [handleUnauthorized]);

   const formatNumber = useCallback((value, digits = 0) => {
      const num = Number(value);
      if (value === null || value === undefined || value === '' || !Number.isFinite(num)) {
         return '—';
      }
      return new Intl.NumberFormat('ko-KR', {
         minimumFractionDigits: digits,
         maximumFractionDigits: digits,
      }).format(num);
   }, []);

   const formatWon = useCallback((value) => {
      const formatted = formatNumber(value, 0);
      return formatted === '—' ? '—' : `${formatted}원`;
   }, [formatNumber]);

   const formatSignedWon = useCallback((value) => {
      const num = Number(value);
      if (value === null || value === undefined || value === '' || !Number.isFinite(num)) {
         return '—';
      }
      return `${num > 0 ? '+' : ''}${formatWon(num)}`;
   }, [formatWon]);

   const formatUpdateTime = useCallback((value) => {
      if (!value) return '—';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '—';
      return new Intl.DateTimeFormat('ko-KR', {
         hour: '2-digit',
         minute: '2-digit',
         second: '2-digit',
         hour12: false,
      }).format(date);
   }, []);

   const getProfitLossColor = useCallback((value) => {
      const num = Number(value);
      if (Number.isFinite(num) && num > 0) return 'text-red-600';
      if (Number.isFinite(num) && num < 0) return 'text-blue-700';
      return 'text-neutral-600';
   }, []);

   const showNotice = useCallback((message, kind = 'error') => {
      setNotice({ message, kind });
   }, []);

   const clearNotice = useCallback(() => {
      setNotice(null);
   }, []);

   const loadWatchlist = useCallback(async ({ showSpinner = false } = {}) => {
      const headers = getAuthHeaders();
      if (!headers) return;

      if (showSpinner) setLoading(true);
      try {
         const { data } = await axios.get(`${API_BASE_URL}/watchlist`, { headers });
         setWatchlist(data.stocks || []);
      } catch (err) {
         if (err.response?.status === 401) {
            handleUnauthorized();
            return;
         }
         showNotice(err.response?.data?.message || '관심 종목 목록을 불러오지 못했습니다.');
      } finally {
         if (showSpinner) setLoading(false);
      }
   }, [getAuthHeaders, handleUnauthorized, showNotice]);

   const connectWebSocket = useCallback(() => {
      if (unmountedRef.current) return;
      const current = getStoredUserInfo();
      if (!current?.token) {
         handleUnauthorized();
         return;
      }

      if (
         socketRef.current &&
         [WebSocket.CONNECTING, WebSocket.OPEN].includes(socketRef.current.readyState)
      ) {
         return;
      }

      const ws = new WebSocket(getWebSocketUrl(current.token));
      socketRef.current = ws;

      ws.addEventListener('message', (event) => {
         let message;
         try {
            message = JSON.parse(event.data);
         } catch {
            return;
         }

         if (message.type === 'snapshot') {
            const nextQuotes = {};
            let latestTime = '';
            for (const quote of message.quotes || []) {
               nextQuotes[quote.code] = quote;
               if (quote.updatedAt && quote.updatedAt > latestTime) {
                  latestTime = quote.updatedAt;
               }
            }
            setQuotesByCode(nextQuotes);

            const nextIndices = {};
            for (const idx of message.indices || []) {
               nextIndices[idx.name] = idx;
            }
            setIndices(nextIndices);

            if (latestTime) setLastUpdated(latestTime);
            if (message.status) {
               setStreamStatus(message.status);
               if (message.status === '실시간 연결됨') {
                  setNotice((prev) => (prev?.kind === 'info' ? null : prev));
               } else if (message.status !== 'connecting') {
                  setNotice({ message: message.status, kind: 'info' });
               }
            }
         }

         if (message.type === 'stock' && message.quote?.code) {
            setQuotesByCode((prev) => ({
               ...prev,
               [message.quote.code]: { ...prev[message.quote.code], ...message.quote },
            }));
            if (message.quote.updatedAt) {
               setLastUpdated(message.quote.updatedAt);
            }
         }

         if (message.type === 'index' && message.index?.name) {
            setIndices((prev) => ({
               ...prev,
               [message.index.name]: message.index,
            }));
         }

         if (message.type === 'status' && message.status) {
            setStreamStatus(message.status);
            if (message.status === '실시간 연결됨') {
               setNotice((prev) => (prev?.kind === 'info' ? null : prev));
            } else {
               setNotice({ message: message.status, kind: 'info' });
            }
         }
      });

      ws.addEventListener('close', (event) => {
         if (socketRef.current === ws) {
            socketRef.current = null;
         }
         if (unmountedRef.current) return;
         if (event.code === 4001) {
            handleUnauthorized();
            return;
         }
         clearTimeout(reconnectTimerRef.current);
         reconnectTimerRef.current = setTimeout(connectWebSocket, 3000);
      });

      ws.addEventListener('error', () => {
         ws.close();
      });
   }, [handleUnauthorized]);

   useEffect(() => {
      unmountedRef.current = false;
      loadWatchlist({ showSpinner: true });
      connectWebSocket();

      return () => {
         unmountedRef.current = true;
         clearTimeout(reconnectTimerRef.current);
         if (socketRef.current) {
            socketRef.current.close();
            socketRef.current = null;
         }
      };
   }, [loadWatchlist, connectWebSocket]);

   const portfolioSummary = useMemo(() => {
      const holdings = watchlist.filter((stock) => Number(stock.quantity) > 0);
      const investedTotal = holdings.reduce(
         (sum, stock) => sum + Number(stock.purchasePrice || 0) * Number(stock.quantity),
         0
      );
      const unpricedCount = holdings.filter((stock) => {
         const quote = quotesByCode[stock.code];
         return !Number.isFinite(Number(quote?.price));
      }).length;
      const complete = unpricedCount === 0;
      const marketTotal = complete
         ? holdings.reduce(
              (sum, stock) => sum + Number(quotesByCode[stock.code]?.price || 0) * Number(stock.quantity),
              0
           )
         : NaN;
      const profitTotal = complete ? marketTotal - investedTotal : NaN;
      const returnRate = complete && investedTotal > 0 ? (profitTotal / investedTotal) * 100 : NaN;

      let statusText = '종목 관리에서 매입단가와 수량을 입력하세요.';
      if (holdings.length > 0 && unpricedCount > 0) {
         statusText = `시세 미확인 ${unpricedCount}개 종목이 있어 평가 합계를 표시하지 않습니다.`;
      } else if (holdings.length > 0) {
         statusText = '현재가 기준 · 실현손익 및 수수료 제외';
      }

      return {
         holdingCount: holdings.length,
         investedTotal,
         marketTotal,
         profitTotal,
         returnRate,
         complete,
         statusText,
      };
   }, [watchlist, quotesByCode]);

   const handleFormChange = useCallback((field, value) => {
      setFormValues((prev) => ({
         ...prev,
         [field]: field === 'code' ? value.toUpperCase() : value,
      }));
   }, []);

   const handleResetForm = useCallback(() => {
      setFormValues(EMPTY_FORM);
   }, []);

   const handleEditStock = useCallback((stock) => {
      setFormValues({
         id: stock.id,
         code: stock.code,
         name: stock.name,
         type: stock.type,
         group: stock.group,
         purchasePrice: String(stock.purchasePrice ?? 0),
         quantity: String(stock.quantity ?? 0),
      });
      setManagerOpen(true);
   }, []);

   const handleSaveStock = useCallback(async (e) => {
      e.preventDefault();
      const headers = getAuthHeaders();
      if (!headers) return;

      const isEditing = Boolean(formValues.id);
      const payload = {
         code: formValues.code.trim().toUpperCase(),
         name: formValues.name.trim(),
         type: formValues.type,
         group: formValues.group,
         purchasePrice: Number(formValues.purchasePrice || 0),
         quantity: Number(formValues.quantity || 0),
      };

      setSaving(true);
      try {
         if (isEditing) {
            await axios.put(`${API_BASE_URL}/watchlist/${formValues.id}`, payload, { headers });
         } else {
            await axios.post(`${API_BASE_URL}/watchlist`, payload, { headers });
         }
         handleResetForm();
         await loadWatchlist();
         connectWebSocket();
         showNotice(isEditing ? '종목 정보를 수정했습니다.' : '종목을 추가했습니다.', 'success');
      } catch (err) {
         if (err.response?.status === 401) {
            handleUnauthorized();
            return;
         }
         showNotice(err.response?.data?.message || '종목 저장에 실패했습니다.');
      } finally {
         setSaving(false);
      }
   }, [formValues, getAuthHeaders, handleResetForm, loadWatchlist, connectWebSocket, showNotice, handleUnauthorized]);

   const handleDeleteStock = useCallback(async (stock) => {
      if (!window.confirm(`${stock.name}을(를) 관심 종목에서 삭제할까요?`)) return;
      const headers = getAuthHeaders();
      if (!headers) return;

      try {
         await axios.delete(`${API_BASE_URL}/watchlist/${stock.id}`, { headers });
         if (formValues.id === stock.id) {
            handleResetForm();
         }
         await loadWatchlist();
         showNotice('종목을 삭제했습니다.', 'success');
      } catch (err) {
         if (err.response?.status === 401) {
            handleUnauthorized();
            return;
         }
         showNotice(err.response?.data?.message || '종목 삭제에 실패했습니다.');
      }
   }, [formValues.id, getAuthHeaders, handleResetForm, loadWatchlist, showNotice, handleUnauthorized]);

   const handleMoveStock = useCallback(async (id, direction) => {
      const headers = getAuthHeaders();
      if (!headers) return;

      try {
         const { data } = await axios.post(
            `${API_BASE_URL}/watchlist/${id}/move`,
            { direction },
            { headers }
         );
         if (data?.stocks) {
            setWatchlist(data.stocks);
         }
      } catch (err) {
         if (err.response?.status === 401) {
            handleUnauthorized();
            return;
         }
         showNotice(err.response?.data?.message || '순서 변경에 실패했습니다.');
      }
   }, [getAuthHeaders, handleUnauthorized, showNotice]);

   const handleLogout = useCallback(() => {
      clearTimeout(reconnectTimerRef.current);
      if (socketRef.current) {
         socketRef.current.close();
         socketRef.current = null;
      }
      clearStoredUserInfo();
      navigate('/', { replace: true });
   }, [navigate]);

   return {
      userInfo,
      watchlist,
      quotesByCode,
      indices,
      lastUpdated,
      streamStatus,
      loading,
      saving,
      notice,
      formValues,
      managerOpen,
      portfolioSummary,
      setManagerOpen,
      clearNotice,
      formatNumber,
      formatWon,
      formatSignedWon,
      formatUpdateTime,
      getProfitLossColor,
      handleFormChange,
      handleResetForm,
      handleEditStock,
      handleSaveStock,
      handleDeleteStock,
      handleMoveStock,
      handleLogout,
   };
};
