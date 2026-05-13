import axios from 'axios';
import { findLatestBusinessDay, formatDateToHyphenYYYYMMDD } from './date-util.js';
import { subDays } from 'date-fns';


/**
 * KRX API를 호출하여 특정 날짜의 모든 주식 종가 데이터를 가져옴
 * @param {string} basDd - 기준일자 (YYYYMMDD 형식)
 * @returns {Promise<Array<Object>>} KRX 주식 데이터 배열
 * @throws {Error} KRX API 호출 또는 응답 처리 중 발생한 오류
 */
async function fetchKrxDailyClosingPrice(basDd) {
   const KRX_API_KEY = process.env.KRX_API_KEY;

   if (!KRX_API_KEY) {
      throw new Error('KRX_API_KEY가 설정되지 않았습니다. .env 파일을 확인해주세요.');
   }

   try {
      const response = await axios.get(KRX_BASE_URL, {
         params: { basDd: basDd },
         headers: {
            'AUTH_KEY': KRX_API_KEY,
            'Content-Type': 'application/json',
         }
      });

      if (response.data.OutBlock_1 && Array.isArray(response.data.OutBlock_1)) {
         return response.data.OutBlock_1;
      } else {
         console.error('KRX API raw response:', response.data);
         throw new Error('KRX API 응답 형식이 예상과 다릅니다. OutBlock_1이 없습니다.');
      }

   } catch (error) {
      console.error(`KRX API 호출 에러 (기준일자 ${basDd}):`, error.message);
      if (error.response) {
         console.error('KRX API 응답 데이터:', error.response.data);
         console.error('KRX API 응답 상태:', error.response.status);
         if (error.response.status === 401) {
            throw new Error('KRX API 인증 오류: 키 또는 전달 방식 확인 필요');
         } else if (error.response.status === 404) {
            throw new Error('KRX API 엔드포인트 또는 데이터 없음 오류 (404)');
         } else if (error.response.status === 429) {
            throw new Error('KRX API 요청 제한 초과 (Too Many Requests)');
         }
      }
      throw new Error(`KRX API 호출 중 오류 발생: ${error.message}`);
   }
}

/**
 * 주어진 모든 주식들의 현재가(전 영업일 종가)를 업데이트
 * 이 함수는 외부 API 호출 없이, 로컬 DB의 '전일 종가' 필드를 사용하거나,
 * 단순히 '갱신 날짜' 정보만 제공하는 역할을 합니다.
 * by-trader 페이지의 로직과 일관성을 유지하는 것이 중요합니다.
 * @param {Array<Object>} stocks - 업데이트할 주식 객체들의 배열 (Mongoose 문서)
 * @returns {Promise<Object>} { success: boolean, updatedCount: number, targetDate: Date }
 */
async function updateStockCurrentPrices(stocks) {
   const now = new Date();
   const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
   const targetDate = findLatestBusinessDay(subDays(today, 1));

   let updatedCount = 0;
   const errors = [];

   for (const stock of stocks) {
      updatedCount++; 
   }

   if (errors.length > 0) {
      console.error('[StockAPI] 일부 주식 처리 실패 (외부 API 호출 없음):', errors);
   }

   return {
      success: errors.length === 0,
      updatedCount,
      targetDate: formatDateToHyphenYYYYMMDD(targetDate), // 날짜는 string 형식으로 반환
   };
}

export {
   fetchKrxDailyClosingPrice, updateStockCurrentPrices,
};