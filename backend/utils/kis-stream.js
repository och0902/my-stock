import WebSocket, { WebSocketServer } from 'ws';
import Watchlist from '../models/watchlist.js';
import { verifyTokenAndLoadUser } from '../middlewares/auth.js';
import {
   credentialsConfigured,
   fetchIndexSnapshot,
   fetchStockSnapshot,
   getApprovalKey,
   getKisWsUrl,
} from './kis-api.js';
import { MAX_REALTIME_STOCK_SUBSCRIPTIONS } from './watchlist-validation.js';
import { DEFAULT_STOCKS } from './default-stocks.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const latestQuotes = new Map();
const latestIndices = new Map();
const clientMeta = new Map(); // ws -> { userId: string, codes: Set<string> }

let browserSockets = null;
let kisSocket = null;
let reconnectTimer = null;
let subscriptionTimer = null;
let snapshotInterval = null;
let streamStatus = 'connecting';
let subscribedCodesKey = '';
let isRefreshingSnapshots = false;

function broadcastAll(message) {
   if (!browserSockets) return;
   const payload = JSON.stringify(message);
   for (const socket of browserSockets.clients) {
      if (socket.readyState === WebSocket.OPEN && clientMeta.has(socket)) {
         socket.send(payload);
      }
   }
}

function broadcastQuote(quote) {
   if (!browserSockets) return;
   const payload = JSON.stringify({ type: 'stock', quote });
   for (const socket of browserSockets.clients) {
      if (socket.readyState !== WebSocket.OPEN) continue;
      const meta = clientMeta.get(socket);
      if (meta?.codes?.has(quote.code)) {
         socket.send(payload);
      }
   }
}

async function getDistinctWatchlistCodes() {
   const codes = await Watchlist.distinct('code');
   if (codes.length > 0) {
      return codes.sort();
   }
   return DEFAULT_STOCKS.map((s) => s.code).sort();
}

export async function syncUserClientCodes(userId) {
   const idStr = userId.toString();
   const hasActiveClient = [...clientMeta.values()].some((meta) => meta.userId === idStr);
   if (!hasActiveClient) return;

   const docs = await Watchlist.find({ user: userId }).select('code').lean();
   const codeSet = new Set(docs.map((doc) => doc.code));

   for (const meta of clientMeta.values()) {
      if (meta.userId === idStr) {
         meta.codes = codeSet;
      }
   }
}

export async function refreshSingleStockSnapshot(code) {
   if (!credentialsConfigured()) return;
   const requestedAt = Date.now();
   try {
      const quote = await fetchStockSnapshot(code);
      const current = latestQuotes.get(code);
      const hasNewerWs = current?.source === 'websocket' && Date.parse(current.updatedAt) >= requestedAt;
      if (quote && !hasNewerWs) {
         latestQuotes.set(code, quote);
         broadcastQuote(quote);
      }
   } catch (error) {
      console.warn(`KIS 종목 시세 스냅샷 실패 (${code}): ${error.message}`);
   }
}

export async function refreshRestSnapshots() {
   if (!credentialsConfigured() || isRefreshingSnapshots) return;
   isRefreshingSnapshots = true;
   try {
      const requestedAt = Date.now();
      const codes = await getDistinctWatchlistCodes();
      for (const code of codes) {
         try {
            const quote = await fetchStockSnapshot(code);
            const current = latestQuotes.get(code);
            const hasNewerWs = current?.source === 'websocket' && Date.parse(current.updatedAt) >= requestedAt;
            if (quote && !hasNewerWs) {
               latestQuotes.set(code, quote);
               broadcastQuote(quote);
            }
         } catch (error) {
            console.warn(`KIS 종목 시세 스냅샷 실패 (${code}): ${error.message}`);
         }
         await wait(200);
      }

      for (const [name, code] of [['KOSPI', '0001'], ['KOSDAQ', '1001']]) {
         try {
            const index = await fetchIndexSnapshot(name, code);
            if (index) {
               latestIndices.set(name, index);
               broadcastAll({ type: 'index', index });
            }
         } catch (error) {
            console.warn(`KIS 지수 스냅샷 실패 (${name}): ${error.message}`);
         }
         await wait(200);
      }
   } finally {
      isRefreshingSnapshots = false;
   }
}

function parseKisMessage(raw) {
   const text = raw.toString();
   if (text === 'PINGPONG' || text.startsWith('{')) {
      try {
         const message = JSON.parse(text);
         if (message.header?.tr_id === 'PINGPONG') {
            if (kisSocket?.readyState === WebSocket.OPEN) {
               kisSocket.send(text);
            }
            return;
         }
         const body = message.body || {};
         if (body.rt_cd && body.rt_cd !== '0') {
            streamStatus = body.msg1 || 'KIS WebSocket 구독 오류';
            broadcastAll({ type: 'status', status: streamStatus });
         }
      } catch {
         // ignore non-data JSON
      }
      return;
   }

   const [prefix, trId, , data] = text.split('|');
   if (prefix !== '0' || !data) return;

   const fields = data.split('^');
   const updatedAt = new Date().toISOString();

   if (trId === 'H0STCNT0') {
      const code = fields[0];
      const quote = {
         code,
         price: Number(fields[2]),
         changeSign: fields[3],
         change: Number(fields[4]),
         changeRate: Number(fields[5]),
         open: Number(fields[7]),
         high: Number(fields[8]),
         low: Number(fields[9]),
         volume: Number(fields[13]),
         updatedAt,
         source: 'websocket',
      };
      latestQuotes.set(code, quote);
      broadcastQuote(quote);
   } else if (trId === 'H0UPCNT0') {
      const code = fields[0];
      const name = code === '0001' ? 'KOSPI' : code === '1001' ? 'KOSDAQ' : code;
      const index = {
         name,
         price: Number(fields[2]),
         changeSign: fields[3],
         change: Number(fields[4]),
         volume: Number(fields[5]),
         changeRate: Number(fields[9]),
         open: Number(fields[10]),
         high: Number(fields[11]),
         low: Number(fields[12]),
         updatedAt,
         source: 'websocket',
      };
      latestIndices.set(name, index);
      broadcastAll({ type: 'index', index });
   }
}

async function connectKisStream() {
   if (!credentialsConfigured()) {
      streamStatus = 'KIS_APP_KEY와 KIS_APP_SECRET을 서버 .env에 설정해 주세요.';
      broadcastAll({ type: 'status', status: streamStatus });
      return;
   }

   try {
      streamStatus = 'KIS WebSocket 인증 중';
      broadcastAll({ type: 'status', status: streamStatus });

      const approvalKey = await getApprovalKey();
      const wsUrl = getKisWsUrl();
      const socket = new WebSocket(wsUrl);
      kisSocket = socket;

      socket.on('open', async () => {
         streamStatus = '실시간 연결됨';
         broadcastAll({ type: 'status', status: streamStatus });

         let codes = [];
         try {
            codes = (await getDistinctWatchlistCodes()).slice(0, MAX_REALTIME_STOCK_SUBSCRIPTIONS);
         } catch {
            codes = DEFAULT_STOCKS.map((s) => s.code).slice(0, MAX_REALTIME_STOCK_SUBSCRIPTIONS);
         }
         subscribedCodesKey = codes.join(',');

         const subscriptions = [
            ...codes.map((code) => ({ tr_id: 'H0STCNT0', tr_key: code })),
            { tr_id: 'H0UPCNT0', tr_key: '0001' },
            { tr_id: 'H0UPCNT0', tr_key: '1001' },
         ];

         let idx = 0;
         clearInterval(subscriptionTimer);
         subscriptionTimer = setInterval(() => {
            if (socket.readyState !== WebSocket.OPEN || idx >= subscriptions.length) {
               clearInterval(subscriptionTimer);
               return;
            }
            const item = subscriptions[idx++];
            socket.send(
               JSON.stringify({
                  header: {
                     approval_key: approvalKey,
                     custtype: 'P',
                     tr_type: '1',
                     'content-type': 'utf-8',
                  },
                  body: { input: item },
               })
            );
         }, 100);
      });

      socket.on('message', parseKisMessage);
      socket.on('error', () => {});
      socket.on('close', () => {
         if (kisSocket !== socket) return;
         streamStatus = '실시간 연결이 끊겨 재연결 중';
         broadcastAll({ type: 'status', status: streamStatus });
         clearTimeout(reconnectTimer);
         reconnectTimer = setTimeout(connectKisStream, 5000);
      });
   } catch (error) {
      streamStatus = error.message || 'KIS 실시간 연결에 실패했습니다.';
      broadcastAll({ type: 'status', status: streamStatus });
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connectKisStream, 10000);
   }
}

export async function refreshKisSubscriptions() {
   if (!credentialsConfigured()) return;

   try {
      const nextCodes = (await getDistinctWatchlistCodes()).slice(0, MAX_REALTIME_STOCK_SUBSCRIPTIONS);
      const nextKey = nextCodes.join(',');
      if (nextKey === subscribedCodesKey && kisSocket?.readyState === WebSocket.OPEN) {
         return;
      }
   } catch {
      // fall through and refresh connection
   }

   clearTimeout(reconnectTimer);
   if (kisSocket && kisSocket.readyState < WebSocket.CLOSING) {
      kisSocket.close();
   } else {
      connectKisStream();
   }
}

export function initializeKisStream(httpServer) {
   browserSockets = new WebSocketServer({ server: httpServer, path: '/api/ws' });

   browserSockets.on('connection', async (socket, req) => {
      try {
         const requestUrl = new URL(req.url || '/api/ws', `http://${req.headers.host || 'localhost'}`);
         const token = requestUrl.searchParams.get('token');
         if (!token) {
            socket.close(4001, 'Unauthorized');
            return;
         }

         const user = await verifyTokenAndLoadUser(token);
         if (!user) {
            socket.close(4001, 'Unauthorized');
            return;
         }

         const docs = await Watchlist.find({ user: user._id }).select('code').lean();
         const codes = new Set(docs.map((doc) => doc.code));
         clientMeta.set(socket, { userId: user._id.toString(), codes });

         const quotes = [...codes]
            .map((code) => latestQuotes.get(code))
            .filter(Boolean);

         socket.send(
            JSON.stringify({
               type: 'snapshot',
               quotes,
               indices: [...latestIndices.values()],
               status: streamStatus,
            })
         );

         socket.on('close', () => {
            clientMeta.delete(socket);
         });
         socket.on('error', () => {
            clientMeta.delete(socket);
         });
      } catch {
         socket.close(4001, 'Unauthorized');
      }
   });

   refreshRestSnapshots();
   clearInterval(snapshotInterval);
   snapshotInterval = setInterval(refreshRestSnapshots, 5 * 60 * 1000);
   connectKisStream();
}

export function getLatestQuoteMap() {
   return latestQuotes;
}
