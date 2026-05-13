import axios from 'axios';
import { subDays } from 'date-fns';
import dotenv from 'dotenv';
dotenv.config();

import { calculateStockMetrics } from './stock-calculations.js';
import { findLatestBusinessDay, formatDateToYYYYMMDD, formatDateToHyphenYYYYMMDD } from './date-util.js'; 


const KRX_API_KEY = process.env.KRX_API_KEY;
const KOSPI_KRX_BASE_URL = process.env.KOSPI_KRX_BASE_URL;
const KOSDAQ_KRX_BASE_URL = process.env.KOSDAQ_KRX_BASE_URL;


/**
 * KRX API를 호출하여 특정 날짜의 모든 주식 종가 데이터를 가져옴 (KOSPI 또는 KOSDAQ)
 * @param {string} basDd - 기준일자 (YYYYMMDD 형식)
 * @param {string} marketType - 'KOSPI' 또는 'KOSDAQ'
 * @returns {Promise<Array<Object>>} KRX 주식 데이터 배열
 * @throws {Error} KRX API 호출 또는 응답 처리 중 발생한 오류
 */
async function fetchKrxDailyClosingPrice(basDd, marketType) {
   if (!KRX_API_KEY) {
      throw new Error('KRX_API_KEY가 설정되지 않았습니다. .env 파일을 확인해주세요.');
   }

   let baseUrl;
   if (marketType === 'KOSPI') {
      baseUrl = KOSPI_KRX_BASE_URL;
   } else if (marketType === 'KOSDAQ') {
      baseUrl = KOSDAQ_KRX_BASE_URL;
   } else {
      throw new Error('유효하지 않은 시장 유형입니다. KOSPI 또는 KOSDAQ을 지정해주세요.');
   }

   try {
      const response = await axios.get(baseUrl, {
         params: { basDd: basDd },
         headers: {
            'AUTH_KEY': KRX_API_KEY,
            'Content-Type': 'application/json',
         }
      });

      if (response.data.OutBlock_1 && Array.isArray(response.data.OutBlock_1)) {
         return response.data.OutBlock_1;
      } else {
         console.error(`KRX API raw response for ${marketType}:`, response.data);
         throw new Error(`KRX ${marketType} API 응답 형식이 예상과 다릅니다. OutBlock_1이 없습니다.`);
      }

   } catch (error) {
      console.error(`KRX ${marketType} API 호출 에러 (기준일자 ${basDd}):`, error.message);
      if (error.response) {
         console.error(`KRX ${marketType} API 응답 데이터:`, error.response.data);
         console.error(`KRX ${marketType} API 응답 상태:`, error.response.status);
         if (error.response.status === 401) {
            throw new Error(`KRX ${marketType} API 인증 오류: 키 또는 전달 방식 확인 필요`);
         } else if (error.response.status === 404) {
            throw new Error(`KRX ${marketType} API 엔드포인트 또는 데이터 없음 오류 (404)`);
         } else if (error.response.status === 429) {
            throw new Error(`KRX ${marketType} API 요청 제한 초과 (Too Many Requests)`);
         }
      }
      throw new Error(`KRX ${marketType} API 호출 중 오류 발생: ${error.message}`);
   }
}

/**
 * 주어진 모든 주식들의 현재가(전 영업일 종가)를 업데이트
 * @param {Array<Object>} stocks - 업데이트할 주식 객체들의 배열 (Mongoose 문서, marketType 포함)
 * @returns {Promise<Object>} { success: boolean, updatedCount: number, targetDate: string }
 */
async function updateStockCurrentPrices(stocks) {
   const now = new Date();
   const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
   const targetDate = findLatestBusinessDay(subDays(today, 1)); // 전일 종가를 기준으로 함
   const formattedTargetDate = formatDateToYYYYMMDD(targetDate); // KRX API 요청용

   let kospiData = [];
   let kosdaqData = [];

   // KOSPI 데이터 미리 가져오기
   try {
      kospiData = await fetchKrxDailyClosingPrice(formattedTargetDate, 'KOSPI');
      console.log(`KOSPI 데이터 ${kospiData.length}개 로드 완료.`);
   } catch (err) {
      console.error(`[updateStockCurrentPrices] KOSPI 데이터 로드 실패: ${err.message}`);
   }

   // KOSDAQ 데이터 미리 가져오기
   try {
      kosdaqData = await fetchKrxDailyClosingPrice(formattedTargetDate, 'KOSDAQ');
      console.log(`KOSDAQ 데이터 ${kosdaqData.length}개 로드 완료.`);
   } catch (err) {
      console.error(`[updateStockCurrentPrices] KOSDAQ 데이터 로드 실패: ${err.message}`);
   }

   let updatedCount = 0;
   const errors = [];

   // Promise.all을 사용하여 병렬 처리
   const updatePromises = stocks.map(async (stock) => {
      let livePrice = null; // 초기화
      let krxData = null;

      if (stock.marketType === 'KOSPI') {
         krxData = kospiData.find(item => item.ISU_CD === stock.code);
      } else if (stock.marketType === 'KOSDAQ') {
         krxData = kosdaqData.find(item => item.ISU_CD === stock.code);
      } else {
         console.warn(`[StockAPI] 알 수 없는 시장 유형: ${stock.marketType} for ${stock.code}`);
         errors.push(`주식 ${stock.name} (${stock.code}) 알 수 없는 시장 유형.`);
         return;
      }

      if (krxData && krxData.TDD_CLSPRC && krxData.TDD_CLSPRC !== '-') {
         const closingPrice = parseInt(krxData.TDD_CLSPRC.replace(/,/g, ''), 10);
         if (!isNaN(closingPrice)) {
            livePrice = closingPrice;
         } else {
            console.warn(`[StockAPI] 유효하지 않은 KRX 종가 파싱: ${stock.code}, 값: ${krxData.TDD_CLSPRC}`);
            errors.push(`주식 ${stock.name} (${stock.code}) 유효하지 않은 종가 데이터.`);
         }
      } else {
         console.warn(`[StockAPI] ${stock.code} (${stock.marketType})에 대한 KRX 데이터를 찾을 수 없습니다. (기준일자: ${formatDateToHyphenYYYYMMDD(targetDate)})`);
         errors.push(`주식 ${stock.name} (${stock.code}) 데이터 없음.`);
      }

      // 현재가 및 파생 데이터 업데이트
      if (livePrice !== null) {
         stock.currentPrice = parseFloat(livePrice.toFixed(2));
         const metrics = calculateStockMetrics(stock); 
         stock.currentValue = metrics.currentValue;
         stock.profitLoss = metrics.profitLoss;
         stock.returnRate = metrics.returnRate;

         try {
            await stock.save(); 
            updatedCount++;
         } catch (saveErr) {
            console.error(`[StockAPI] 주식 ${stock.code} 저장 실패:`, saveErr);
            errors.push(`주식 ${stock.name} (${stock.code}) 저장 실패: ${saveErr.message}`);
         }
      }
   });

   await Promise.all(updatePromises); 

   if (errors.length > 0) {
      console.error('[StockAPI] 일부 주식 갱신 실패:', errors);
   }

   return {
      success: errors.length === 0, 
      updatedCount,
      targetDate: formatDateToHyphenYYYYMMDD(targetDate),
   };
}

export {
   updateStockCurrentPrices,
};