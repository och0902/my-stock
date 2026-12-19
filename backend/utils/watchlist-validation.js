export const MAX_WATCHLIST_PER_USER = 38;
export const MAX_REALTIME_STOCK_SUBSCRIPTIONS = 38;

export function validateWatchlistInput(body = {}) {
   const code = String(body.code || '').trim().toUpperCase();
   const name = String(body.name || '').trim();
   const type = body.type === '주식' ? '주식' : body.type === 'ETF' ? 'ETF' : '';
   const group = body.group === 'KOSDAQ' ? 'KOSDAQ' : body.group === 'KOSPI' ? 'KOSPI' : '';
   const purchasePrice = Number(body.purchasePrice ?? 0);
   const quantity = Number(body.quantity ?? 0);

   if (!/^[A-Z0-9]{6}$/.test(code)) {
      return { error: '종목코드는 영문 또는 숫자 6자리로 입력해 주세요.' };
   }
   if (!name || name.length > 80) {
      return { error: '종목명은 1~80자로 입력해 주세요.' };
   }
   if (!type || !group) {
      return { error: '종목 유형과 표시 그룹을 선택해 주세요.' };
   }
   if (!Number.isFinite(purchasePrice) || purchasePrice < 0 || purchasePrice > 1000000000) {
      return { error: '매입단가는 0~1,000,000,000원 사이로 입력해 주세요.' };
   }
   if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 1000000000) {
      return { error: '보유수량은 0 이상의 정수로 입력해 주세요.' };
   }

   return { value: { code, name, type, group, purchasePrice, quantity } };
}
