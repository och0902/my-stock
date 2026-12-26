const getBaseUrl = () =>
   (process.env.KIS_BASE_URL || 'https://openapi.koreainvestment.com:9443').replace(/\/$/, '');

const KIS_MIN_REQUEST_INTERVAL_MS = 1100;
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
async function fetchWithRetry(url, options) {
   for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
         const response = await fetch(url, options);
         if (response.status < 500 || attempt === 2) return response;
      } catch (error) {
         if (attempt === 2) throw error;
      }
      await wait(1000 * (attempt + 1));
   }
}
let lastKisRequestAt = 0;
let kisRequestQueue = Promise.resolve();

let restTokenCache = { value: null, expiresAt: 0 };
let restTokenRequest = null;

export function credentialsConfigured() {
   return Boolean(process.env.KIS_APP_KEY && process.env.KIS_APP_SECRET);
}

export function getKisWsUrl() {
   if (process.env.KIS_WS_URL) {
      return process.env.KIS_WS_URL;
   }
   return getBaseUrl().includes('openapivts')
      ? 'ws://ops.koreainvestment.com:31000'
      : 'ws://ops.koreainvestment.com:21000';
}

export async function getRestAccessToken() {
   if (restTokenCache.value && Date.now() < restTokenCache.expiresAt) {
      return restTokenCache.value;
   }

   if (!restTokenRequest) {
      restTokenRequest = (async () => {
         const response = await fetchWithRetry(`${getBaseUrl()}/oauth2/tokenP`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
               grant_type: 'client_credentials',
               appkey: process.env.KIS_APP_KEY,
               appsecret: process.env.KIS_APP_SECRET,
            }),
         });
         const data = await response.json().catch(() => ({}));
         if (!response.ok || !data.access_token) {
            throw new Error(data.msg1 || 'KIS 시세 조회 인증에 실패했습니다.');
         }
         const lifetime = Number(data.expires_in) || 86400;
         restTokenCache = {
            value: data.access_token,
            expiresAt: Date.now() + Math.max(60, lifetime - 300) * 1000,
         };
         return restTokenCache.value;
      })();
   }

   try {
      return await restTokenRequest;
   } finally {
      restTokenRequest = null;
   }
}

export async function kisGet(endpoint, params, trId) {
   const token = await getRestAccessToken();
   const url = new URL(`${getBaseUrl()}${endpoint}`);
   Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

   const request = kisRequestQueue.then(async () => {
      const remainingDelay = KIS_MIN_REQUEST_INTERVAL_MS - (Date.now() - lastKisRequestAt);
      if (remainingDelay > 0) await wait(remainingDelay);

      let rateLimitRetries = 0;
      while (true) {
         lastKisRequestAt = Date.now();
         const response = await fetchWithRetry(url, {
            headers: {
               'content-type': 'application/json; charset=utf-8',
               authorization: `Bearer ${token}`,
               appkey: process.env.KIS_APP_KEY,
               appsecret: process.env.KIS_APP_SECRET,
               tr_id: trId,
            },
         });

         const payload = await response.json().catch(() => ({}));
         if (response.ok && payload.rt_cd === '0') return payload;

         const error = new Error(payload.msg1 || 'KIS 시세 조회에 실패했습니다.');
         error.code = payload.msg_cd;
         const isRateLimited = payload.msg_cd === 'EGW00201' || error.message.includes('초당 거래건수');
         if (!isRateLimited || rateLimitRetries >= 2) throw error;

         rateLimitRetries += 1;
         const retryDelay = 1500 * rateLimitRetries;
         console.warn(`KIS REST 호출 제한 감지: ${trId}, ${retryDelay}ms 후 재시도 (${rateLimitRetries}/2)`);
         await wait(retryDelay);
      }
   });

   kisRequestQueue = request.catch(() => {});
   return request;
}

export async function getApprovalKey() {
   const response = await fetchWithRetry(`${getBaseUrl()}/oauth2/Approval`, {
      method: 'POST',
      headers: {
         'content-type': 'application/json; charset=utf-8',
         accept: 'text/plain',
      },
      body: JSON.stringify({
         grant_type: 'client_credentials',
         appkey: process.env.KIS_APP_KEY,
         secretkey: process.env.KIS_APP_SECRET,
      }),
   });

   const data = await response.json().catch(() => ({}));
   if (!response.ok || !data.approval_key) {
      throw new Error(data.msg1 || '실시간 WebSocket 접속키 발급에 실패했습니다.');
   }
   return data.approval_key;
}

export async function fetchStockSnapshot(code) {
   const payload = await kisGet(
      '/uapi/domestic-stock/v1/quotations/inquire-price',
      { FID_COND_MRKT_DIV_CODE: 'J', FID_INPUT_ISCD: code },
      'FHKST01010100'
   );
   const row = payload.output || {};
   const price = Number(row.stck_prpr);
   if (!(price > 0)) {
      return null;
   }
   return {
      code,
      price,
      change: Number(row.prdy_vrss),
      changeRate: Number(row.prdy_ctrt),
      changeSign: row.prdy_vrss_sign,
      volume: Number(row.acml_vol),
      open: Number(row.stck_oprc),
      high: Number(row.stck_hgpr),
      low: Number(row.stck_lwpr),
      previousClose: Number(row.stck_sdpr),
      tradeDate: row.stck_bsop_date || '',
      source: 'rest',
      updatedAt: new Date().toISOString(),
   };
}

export async function fetchIndexSnapshot(name, code) {
   const payload = await kisGet(
      '/uapi/domestic-stock/v1/quotations/inquire-index-price',
      { FID_COND_MRKT_DIV_CODE: 'U', FID_INPUT_ISCD: code },
      'FHPUP02100000'
   );
   const row = payload.output || {};
   const price = Number(row.bstp_nmix_prpr);
   if (!(price > 0)) {
      return null;
   }
   return {
      name,
      price,
      change: Number(row.bstp_nmix_prdy_vrss),
      changeRate: Number(row.bstp_nmix_prdy_ctrt ?? row.prdy_ctrt),
      changeSign: row.prdy_vrss_sign,
      source: 'rest',
      updatedAt: new Date().toISOString(),
   };
}

export async function fetchInvestorSnapshot(name, market, subCode) {
   const payload = await kisGet(
      '/uapi/domestic-stock/v1/quotations/inquire-investor-time-by-market',
      { FID_INPUT_ISCD: market, FID_INPUT_ISCD_2: subCode },
      'FHPTJ04030000'
   );
   const row = Array.isArray(payload.output) ? payload.output[0] : payload.output || {};
   const toHundredMillionWon = (value) => {
      const amount = Number(value);
      // KIS reports investor transaction values in million won; 100 million won equals 100 of these units.
      return Number.isFinite(amount) ? amount / 100 : null;
   };

   return {
      market: name,
      individual: toHundredMillionWon(row.prsn_ntby_tr_pbmn),
      foreign: toHundredMillionWon(row.frgn_ntby_tr_pbmn),
      institution: toHundredMillionWon(row.orgn_ntby_tr_pbmn),
      source: 'rest',
      updatedAt: new Date().toISOString(),
   };
}
