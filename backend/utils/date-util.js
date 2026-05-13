import { isWeekend, subDays, format, parseISO, isSameDay } from 'date-fns'

/**
 * 한국 공휴일 목록 (2025년 기준 예시. 매년 업데이트 필요)
 */
const KOREAN_HOLIDAYS = [
   '2025-01-01', // 신정
   '2025-01-28', '2025-01-29', '2025-01-30', // 설날
   '2025-03-01', // 삼일절
   '2025-05-05', // 어린이날
   '2025-05-06', // 어린이날 대체 공휴일 (화요일) - 실제 공휴일 데이터 확인 필요
   '2025-05-28', // 부처님 오신 날
   '2025-06-06', // 현충일
   '2025-08-15', // 광복절
   '2025-09-29', '2025-09-30', '2025-10-01', // 추석
   '2025-10-03', // 개천절
   '2025-10-09', // 한글날
   '2025-12-25', // 성탄절
].map(dateStr => parseISO(dateStr)); // Date 객체로 변환

/**
 * 주어진 날짜가 주말(토, 일)인지 확인
 * @param {Date} date - 확인할 날짜 객체
 * @returns {boolean} 주말이면 true, 아니면 false
 */
const isDateWeekend = (date) => {
   return isWeekend(date);
};

/**
 * 주어진 날짜가 한국 공휴일인지 확인
 * @param {Date} date - 확인할 날짜 객체
 * @returns {boolean} 한국 공휴일이면 true, 아니면 false
 */
const isKoreanHoliday = (date) => {
   return KOREAN_HOLIDAYS.some(holiday => isSameDay(date, holiday));
};

/**
 * 주어진 날짜가 한국의 영업일(주말X, 공휴일X)인지 확인
 * @param {Date} date - 확인할 날짜 객체
 * @returns {boolean} 영업일이면 true, 아니면 false
 */
const isKoreanBusinessDay = (date) => {
   return !isDateWeekend(date) && !isKoreanHoliday(date);
};

/**
 * 주어진 날짜로부터 가장 최근의 영업일을 찾음
 * @param {Date} startDate - 검색을 시작할 날짜
 * @returns {Date} 가장 최근의 영업일 날짜 객체
 */

const findLatestBusinessDay = (startDate) => {
   let date = startDate;
   // 넉넉하게 10일 정도 뒤로 탐색 (연속 공휴일 등 대비)
   for (let i = 0; i < 10; i++) {
      if (isKoreanBusinessDay(date)) {
         return date;
      }
      date = subDays(date, 1); // 하루씩 뒤로 이동
   }
   // 예외 상황: 10일 내에 영업일이 없으면 (거의 없을 일) 시작일 반환
   return startDate;
};

/**
 * Date 객체를 YYYYMMDD 형식의 문자열로 포맷
 * @param {Date} date - 포맷할 날짜 객체
 * @returns {string} 'YYYYMMDD' 형식의 문자열 (KRX API용)
 */
const formatDateToYYYYMMDD = (date) => {
   return format(date, 'yyyyMMdd');
};

/**
 * Date 객체를 YYYY-MM-DD 형식의 문자열로 포맷
 * @param {Date} date - 포맷할 날짜 객체
 * @returns {string} 'YYYY-MM-DD' 형식의 문자열 (일반적인 표시용)
 */
const formatDateToHyphenYYYYMMDD = (date) => {
   return format(date, 'yyyy-MM-dd');
};

export {
   KOREAN_HOLIDAYS, 
   isDateWeekend, isKoreanHoliday, isKoreanBusinessDay,
   findLatestBusinessDay, formatDateToYYYYMMDD, formatDateToHyphenYYYYMMDD
};