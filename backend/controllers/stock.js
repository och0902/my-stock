import asyncHandler from 'express-async-handler';
import Stock from '../models/stock.js';
import Trader from '../models/trader.js';
import { updateStockCurrentPrices } from '../utils/stock-api.js';
import { calculateStockMetrics, calculatePortfolioSummary } from '../utils/stock-calculations.js';
import { findLatestBusinessDay, formatDateToHyphenYYYYMMDD } from '../utils/date-util.js';
import { subDays } from 'date-fns';


// --- 컨트롤러 함수들 ---

// @desc    특정 투자자의 주식 가져오기
// @route   GET /api/traders/:traderId/stocks
// @access  Private
const getStocksByTrader = asyncHandler(async (req, res) => {
   const { traderId } = req.params;
   const stocks = await Stock.find({ trader: traderId, user: req.user._id });

   const processedStocks = stocks.map(stock => {
      const metrics = calculateStockMetrics(stock);
      return {
         ...stock.toObject(),
         ...metrics,
      };
   });

   const portfolioSummary = calculatePortfolioSummary(processedStocks);

   const now = new Date();
   const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
   const dataRefreshDate = findLatestBusinessDay(subDays(today, 1)); // 전일 종가 기준

   res.status(200).json({
      stocks: processedStocks,
      summary: portfolioSummary,
      dataRefreshDate: formatDateToHyphenYYYYMMDD(dataRefreshDate) // 날짜 형식 통일
   });
});


// @desc    주식 추가
// @route   POST /api/traders/:traderId/stocks
// @access  Private
const createStock = asyncHandler(async (req, res) => {
   const { traderId } = req.params;
   const { code, name, marketType, quantity, purchaseAmount, averagePrice } = req.body;

   if (!code || !name || !marketType || !quantity || !purchaseAmount || !averagePrice) {
      res.status(400);
      throw new Error('모든 필수 항목을 입력해주세요.');
   }

   if (!['KOSPI', 'KOSDAQ'].includes(marketType)) {
      res.status(400);
      throw new Error('유효하지 않은 시장 유형입니다. KOSPI 또는 KOSDAQ을 입력해주세요.');
   }

   const trader = await Trader.findById(traderId);
   if (!trader) {
      res.status(404);
      throw new Error('해당 투자자를 찾을 수 없습니다.');
   }

   if (trader.user.toString() !== req.user._id.toString()) {
      res.status(401);
      throw new Error('다른 사용자의 투자자에 주식을 추가할 수 없습니다.');
   }

   const stock = await Stock.create({
      trader: traderId,
      user: req.user._id,
      code,
      name,
      marketType,
      quantity,
      purchaseAmount,
      averagePrice, // 초기 currentPrice 설정
   });

   res.status(201).json(stock);
});


// @desc    단일 주식 조회
// @route   GET /api/traders/:traderId/stocks/:id
// @access  Private
const getStockById = asyncHandler(async (req, res) => {
   const stock = await Stock.findById(req.params.id);

   if (!stock) {
      res.status(404);
      throw new Error('주식을 찾을 수 없습니다.');
   }

   if (stock.user.toString() !== req.user._id.toString()) {
      res.status(401);
      throw new Error('이 주식에 대한 권한이 없습니다.');
   }

   // 주식 메트릭 계산 (이 부분은 프론트엔드에서 계산하는 것과 동일해야 함)
   const metrics = calculateStockMetrics(stock);

   res.status(200).json({
      ...stock.toObject(),
      ...metrics,
   });
});


// @desc    주식 업데이트
// @route   PUT /api/traders/:traderId/stocks/:id
// @access  Private
const updateStock = asyncHandler(async (req, res) => {
   // marketType도 업데이트 가능하도록 추가
   const { code, name, marketType, quantity, purchasePrice, transactionDate, currentPrice } = req.body;

   let stock = await Stock.findById(req.params.id);

   if (!stock) {
      res.status(404);
      throw new Error('주식을 찾을 수 없습니다.');
   }

   if (stock.user.toString() !== req.user._id.toString()) {
      res.status(401);
      throw new Error('이 주식에 대한 권한이 없습니다.');
   }
   
   // marketType 유효성 검사 (업데이트 시)
   if (marketType && !['KOSPI', 'KOSDAQ'].includes(marketType)) {
      res.status(400);
      throw new Error('유효하지 않은 시장 유형입니다. KOSPI 또는 KOSDAQ을 입력해주세요.');
   }


   stock.code = code || stock.code;
   stock.name = name || stock.name;
   stock.marketType = marketType || stock.marketType;
   stock.quantity = quantity || stock.quantity;
   stock.purchasePrice = purchasePrice || stock.purchasePrice;
   stock.transactionDate = transactionDate || stock.transactionDate;
   stock.currentPrice = currentPrice || stock.currentPrice; // currentPrice도 업데이트 가능하도록

   const updatedStock = await stock.save();

   // 업데이트된 주식 메트릭 계산
   const metrics = calculateStockMetrics(updatedStock);

   res.status(200).json({
      ...updatedStock.toObject(),
      ...metrics,
   });
});


// @desc    주식 삭제
// @route   DELETE /api/traders/:traderId/stocks/:id
// @access  Private
const deleteStock = asyncHandler(async (req, res) => {
   const stock = await Stock.findById(req.params.id);

   if (!stock) {
      res.status(404);
      throw new Error('주식을 찾을 수 없습니다.');
   }

   if (stock.user.toString() !== req.user._id.toString()) {
      res.status(401);
      throw new Error('이 주식에 대한 권한이 없습니다.');
   }

   await Stock.deleteOne({ _id: req.params.id });
   res.status(200).json({ message: '주식이 성공적으로 삭제되었습니다.' });
});


// @desc    특정 트레이더의 주식 데이터를 갱신 (실시간 시세 반영)
// @route   POST /api/traders/:traderId/stocks/refresh
// @access  Private
const refreshStocksDataByTrader = asyncHandler(async (req, res) => {
   const { traderId } = req.params;
   const user = req.user;

   const stocks = await Stock.find({ trader: traderId, user: user._id });

   if (stocks.length === 0) {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const dataRefreshDate = findLatestBusinessDay(subDays(today, 1)); // 전일 종가 기준
      return res.status(200).json({ message: '갱신할 주식 데이터가 없습니다.', dataRefreshDate: formatDateToHyphenYYYYMMDD(dataRefreshDate) });
   }

   // utils/stock-api.js에서 임포트한 updateStockCurrentPrices 사용
   const { success, updatedCount, targetDate } = await updateStockCurrentPrices(stocks);

   if (!success) {
      return res.status(500).json({ message: '주식 데이터를 갱신하는 데 실패했습니다.' });
   }

   res.status(200).json({
      message: `주식 ${updatedCount}개를 성공적으로 갱신했습니다.`,
      dataRefreshDate: targetDate, // updateStockCurrentPrices에서 이미 포맷된 문자열 반환
   });
});


// @desc    로그인한 사용자의 모든 주식 가져오기 (by-stock 페이지 '전체보기' 용)
// @route   GET /api/stocks/all
// @access  Private
const getAllStocksForUser = asyncHandler(async (req, res) => {
   const stocks = await Stock.find({ user: req.user._id });

   // 이 부분도 최신 가격 갱신 대신 DB에 저장된 값 사용
   const processedStocks = stocks.map(stock => {
      const metrics = calculateStockMetrics(stock);
      return {
         ...stock.toObject(),
         ...metrics,
      };
   });

   const portfolioSummary = calculatePortfolioSummary(processedStocks);

   const now = new Date();
   const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
   const dataRefreshDate = findLatestBusinessDay(subDays(today, 1)); // 전일 종가 기준 (by-trader와 일치)

   res.status(200).json({
      stocks: processedStocks,
      summary: portfolioSummary,
      dataRefreshDate: formatDateToHyphenYYYYMMDD(dataRefreshDate) // 날짜 형식 통일
   });
});


// @desc    로그인한 사용자의 모든 주식 데이터를 갱신 (전체 주식 대상)
// @route   POST /api/stocks/refresh-all
// @access  Private
const refreshAllStocksData = asyncHandler(async (req, res) => {
   const userId = req.user._id;
   const allStocks = await Stock.find({ user: userId });

   if (allStocks.length === 0) {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const dataRefreshDate = findLatestBusinessDay(subDays(today, 1)); // 전일 종가 기준
      return res.status(200).json({ message: '갱신할 주식 데이터가 없습니다.', dataRefreshDate: formatDateToHyphenYYYYMMDD(dataRefreshDate) });
   }

   // utils/stock-api.js에서 임포트한 updateStockCurrentPrices 사용
   const { success, updatedCount, targetDate } = await updateStockCurrentPrices(allStocks);

   if (!success) {
      return res.status(500).json({ message: '모든 주식 데이터를 갱신하는 데 실패했습니다. (내부 로직 오류)' });
   }

   res.status(200).json({
      message: `모든 주식 ${updatedCount}개를 성공적으로 갱신했습니다.`,
      dataRefreshDate: targetDate, // updateStockCurrentPrices에서 이미 포맷된 문자열 반환
   });
});


// @desc    모든 투자자의 주식 데이터를 통합하여 가져오기 (by-stock 페이지 '종목별 현황' 용)
// @route   GET /api/stocks/overall
// @access  Private
const getOverallStocks = asyncHandler(async (req, res) => {
   const allUserStocks = await Stock.find({ user: req.user._id });

   const processedStocks = allUserStocks.map(stock => {
      const metrics = calculateStockMetrics(stock);
      return {
         ...stock.toObject(),
         ...metrics,
      };
   });

   const portfolioSummary = calculatePortfolioSummary(processedStocks);

   const now = new Date();
   const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
   const dataRefreshDate = findLatestBusinessDay(subDays(today, 1));

   res.status(200).json({
      stocks: processedStocks,
      summary: portfolioSummary,
      dataRefreshDate: formatDateToHyphenYYYYMMDD(dataRefreshDate)
   });
});


export {
   getStocksByTrader, createStock, getStockById, updateStock, deleteStock, 
   refreshStocksDataByTrader, getAllStocksForUser, refreshAllStocksData, 
   getOverallStocks // 현재 /api/stocks/all이 처리하므로 직접 사용되지는 않음
};