const getBaseUrl = () =>
   (process.env.KIS_BASE_URL || 'https://openapi.koreainvestment.com:9443').replace(/\/$/, '');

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
         const response = await fetch(`${getBaseUrl()}/oauth2/tokenP`, {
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

   const response = await fetch(url, {
      headers: {
         'content-type': 'application/json; charset=utf-8',
         authorization: `Bearer ${token}`,
         appkey: process.env.KIS_APP_KEY,
         appsecret: process.env.KIS_APP_SECRET,
         tr_id: trId,
      },
   });

   const payload = await response.json().catch(() => ({}));
   if (!response.ok || payload.rt_cd !== '0') {
      throw new Error(payload.msg1 || 'KIS 시세 조회에 실패했습니다.');
   }
   return payload;
}

export async function getApprovalKey() {
   const response = await fetch(`${getBaseUrl()}/oauth2/Approval`, {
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
