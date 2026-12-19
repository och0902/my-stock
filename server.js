require('dotenv').config();

const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const browserSockets = new WebSocket.Server({ server, path: '/ws' });
const PORT = Number(process.env.PORT) || 3000;
const BASE_URL = (process.env.KIS_BASE_URL || 'https://openapi.koreainvestment.com:9443').replace(/\/$/, '');
const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new sqlite3.Database(path.join(DATA_DIR, 'stocks.sqlite'));

const DEFAULT_STOCKS = [
  ['069500', 'KODEX 200'], ['122630', 'KODEX 레버리지'], ['091160', 'KODEX 반도체'],
  ['005930', '삼성전자', '주식'], ['0193W0', 'KODEX 삼성전자단일종목레버리지'],
  ['000660', 'SK하이닉스', '주식'], ['0193T0', 'KODEX SK하이닉스단일종목레버리지'],
  ['395160', 'KODEX AI반도체TOP2플러스'], ['005380', '현대차', '주식'],
  ['138540', 'TIGER 현대차그룹플러스'], ['487230', 'KODEX 미국AI전력핵심인프라'],
  ['471040', 'KOACT 글로벌AI로봇액티브'], ['0183J0', 'TIGER 미국우주테크'],
  ['411060', 'ACE KRX금현물'], ['0163Y0', 'KOACT 코스닥액티브', 'ETF', 'KOSDAQ'],
  ['229200', 'KODEX 코스닥150', 'ETF', 'KOSDAQ'], ['305720', 'KODEX 2차전지산업'],
  ['462900', 'KOACT 바이오헬스케어액티브']
].map(([code, name, type = 'ETF', group = 'KOSPI'], sortOrder) => ({ code, name, type, group, sortOrder }));

const dbRun = (sql, params = []) => new Promise((resolve, reject) => {
  db.run(sql, params, function (error) {
    if (error) reject(error);
    else resolve({ id: this.lastID, changes: this.changes });
  });
});
const dbGet = (sql, params = []) => new Promise((resolve, reject) => {
  db.get(sql, params, (error, row) => error ? reject(error) : resolve(row));
});
const dbAll = (sql, params = []) => new Promise((resolve, reject) => {
  db.all(sql, params, (error, rows) => error ? reject(error) : resolve(rows));
});

async function initializeDatabase() {
  await dbRun(`CREATE TABLE IF NOT EXISTS watchlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'ETF',
    group_name TEXT NOT NULL DEFAULT 'KOSPI',
    sort_order INTEGER NOT NULL DEFAULT 0,
    purchase_price REAL NOT NULL DEFAULT 0,
    quantity INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  const columns = await dbAll('PRAGMA table_info(watchlist)');
  const columnNames = new Set(columns.map(column => column.name));
  if (!columnNames.has('purchase_price')) await dbRun('ALTER TABLE watchlist ADD COLUMN purchase_price REAL NOT NULL DEFAULT 0');
  if (!columnNames.has('quantity')) await dbRun('ALTER TABLE watchlist ADD COLUMN quantity INTEGER NOT NULL DEFAULT 0');
  const count = await dbGet('SELECT COUNT(*) AS count FROM watchlist');
  if (count.count === 0) {
    for (let i = 0; i < DEFAULT_STOCKS.length; i += 1) {
      const stock = DEFAULT_STOCKS[i];
      await dbRun(
        'INSERT INTO watchlist (code, name, type, group_name, sort_order) VALUES (?, ?, ?, ?, ?)',
        [stock.code, stock.name, stock.type, stock.group, i]
      );
    }
  }
}

const latestQuotes = new Map();
const latestIndices = new Map();
let restTokenCache = { value: null, expiresAt: 0 };
let restTokenRequest = null;
let kisSocket = null;
let reconnectTimer = null;
let subscriptionTimer = null;
let streamStatus = 'connecting';

app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function credentialsConfigured() {
  return Boolean(process.env.KIS_APP_KEY && process.env.KIS_APP_SECRET);
}

async function getRestAccessToken() {
  if (restTokenCache.value && Date.now() < restTokenCache.expiresAt) return restTokenCache.value;
  if (!restTokenRequest) {
    restTokenRequest = (async () => {
      const response = await fetch(`${BASE_URL}/oauth2/tokenP`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ grant_type: 'client_credentials', appkey: process.env.KIS_APP_KEY, appsecret: process.env.KIS_APP_SECRET })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.access_token) throw new Error(data.msg1 || 'KIS 시세 조회 인증에 실패했습니다.');
      const lifetime = Number(data.expires_in) || 86400;
      restTokenCache = { value: data.access_token, expiresAt: Date.now() + Math.max(60, lifetime - 300) * 1000 };
      return restTokenCache.value;
    })();
  }
  try { return await restTokenRequest; }
  finally { restTokenRequest = null; }
}

async function kisGet(endpoint, params, trId) {
  const token = await getRestAccessToken();
  const url = new URL(`${BASE_URL}${endpoint}`);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  const response = await fetch(url, {
    headers: {
      'content-type': 'application/json; charset=utf-8', authorization: `Bearer ${token}`,
      appkey: process.env.KIS_APP_KEY, appsecret: process.env.KIS_APP_SECRET, tr_id: trId
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.rt_cd !== '0') throw new Error(payload.msg1 || 'KIS 시세 조회에 실패했습니다.');
  return payload;
}

const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

async function refreshRestSnapshots() {
  if (!credentialsConfigured()) return;
  const requestedAt = Date.now();
  const stocks = await dbAll('SELECT id, code FROM watchlist ORDER BY sort_order, id');
  for (const stock of stocks) {
    try {
      const payload = await kisGet('/uapi/domestic-stock/v1/quotations/inquire-price', {
        FID_COND_MRKT_DIV_CODE: 'J', FID_INPUT_ISCD: stock.code
      }, 'FHKST01010100');
      const row = payload.output || {};
      const price = Number(row.stck_prpr);
      if (price > 0 && !(latestQuotes.get(stock.code)?.source === 'websocket' && Date.parse(latestQuotes.get(stock.code).updatedAt) >= requestedAt)) {
        const quote = {
          code: stock.code, price, change: Number(row.prdy_vrss), changeRate: Number(row.prdy_ctrt),
          changeSign: row.prdy_vrss_sign, volume: Number(row.acml_vol), open: Number(row.stck_oprc),
          high: Number(row.stck_hgpr), low: Number(row.stck_lwpr), previousClose: Number(row.stck_sdpr),
          source: 'rest', updatedAt: new Date().toISOString()
        };
        latestQuotes.set(stock.code, quote);
        broadcast({ type: 'stock', stock: { id: stock.id, ...quote } });
      }
    } catch (error) {
      console.warn(`KIS 종목 시세 스냅샷 실패 (${stock.code}): ${error.message}`);
    }
    await wait(200);
  }

  for (const [name, code] of [['KOSPI', '0001'], ['KOSDAQ', '1001']]) {
    try {
      const payload = await kisGet('/uapi/domestic-stock/v1/quotations/inquire-index-price', {
        FID_COND_MRKT_DIV_CODE: 'U', FID_INPUT_ISCD: code
      }, 'FHPUP02100000');
      const row = payload.output || {};
      const price = Number(row.bstp_nmix_prpr);
      if (price > 0) {
        const index = {
          name, price, change: Number(row.bstp_nmix_prdy_vrss),
          changeRate: Number(row.bstp_nmix_prdy_ctrt ?? row.prdy_ctrt),
          changeSign: row.prdy_vrss_sign, source: 'rest', updatedAt: new Date().toISOString()
        };
        latestIndices.set(name, index);
        broadcast({ type: 'index', index });
      }
    } catch (error) {
      console.warn(`KIS 지수 스냅샷 실패 (${name}): ${error.message}`);
    }
    await wait(200);
  }
}

function broadcast(message) {
  const payload = JSON.stringify(message);
  for (const socket of browserSockets.clients) {
    if (socket.readyState === WebSocket.OPEN) socket.send(payload);
  }
}

async function getApprovalKey() {
  const response = await fetch(`${BASE_URL}/oauth2/Approval`, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8', accept: 'text/plain' },
    body: JSON.stringify({ grant_type: 'client_credentials', appkey: process.env.KIS_APP_KEY, secretkey: process.env.KIS_APP_SECRET })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.approval_key) throw new Error(data.msg1 || '실시간 WebSocket 접속키 발급에 실패했습니다.');
  return data.approval_key;
}

function parseKisMessage(raw) {
  const text = raw.toString();
  if (text === 'PINGPONG' || text.startsWith('{')) {
    try {
      const message = JSON.parse(text);
      if (message.header?.tr_id === 'PINGPONG') {
        if (kisSocket?.readyState === WebSocket.OPEN) kisSocket.send(text);
        return;
      }
      const body = message.body || {};
      if (body.rt_cd && body.rt_cd !== '0') {
        streamStatus = body.msg1 || 'KIS WebSocket 구독 오류';
        broadcast({ type: 'status', status: streamStatus });
      }
    } catch (_) { /* ignore non-data JSON */ }
    return;
  }
  const [prefix, trId, , data] = text.split('|');
  if (prefix !== '0' || !data) return;
  const fields = data.split('^');
  const numeric = (value) => Number(value);
  const updatedAt = new Date().toISOString();
  if (trId === 'H0STCNT0') {
    const code = fields[0];
    const quote = {
      code, price: numeric(fields[2]), changeSign: fields[3], change: numeric(fields[4]),
      changeRate: numeric(fields[5]), open: numeric(fields[7]), high: numeric(fields[8]),
      low: numeric(fields[9]), volume: numeric(fields[13]), updatedAt, source: 'websocket'
    };
    latestQuotes.set(code, quote);
    dbGet('SELECT id FROM watchlist WHERE code = ?', [code]).then(stock => {
      if (stock) broadcast({ type: 'stock', stock: { id: stock.id, ...quote } });
    }).catch(() => {});
  } else if (trId === 'H0UPCNT0') {
    const code = fields[0];
    const name = code === '0001' ? 'KOSPI' : code === '1001' ? 'KOSDAQ' : code;
    const index = {
      name, price: numeric(fields[2]), changeSign: fields[3], change: numeric(fields[4]),
      volume: numeric(fields[5]), changeRate: numeric(fields[9]), open: numeric(fields[10]),
      high: numeric(fields[11]), low: numeric(fields[12]), updatedAt, source: 'websocket'
    };
    latestIndices.set(name, index);
    broadcast({ type: 'index', index });
  }
}

async function connectKisStream() {
  if (!credentialsConfigured()) {
    streamStatus = 'KIS_APP_KEY와 KIS_APP_SECRET을 .env에 설정해 주세요.';
    broadcast({ type: 'status', status: streamStatus });
    return;
  }
  try {
    streamStatus = 'KIS WebSocket 인증 중';
    broadcast({ type: 'status', status: streamStatus });
    const approvalKey = await getApprovalKey();
    const defaultWsUrl = BASE_URL.includes('openapivts')
      ? 'ws://ops.koreainvestment.com:31000'
      : 'ws://ops.koreainvestment.com:21000';
    const wsUrl = process.env.KIS_WS_URL || defaultWsUrl;
    const socket = new WebSocket(wsUrl);
    kisSocket = socket;
    socket.on('open', async () => {
      streamStatus = '실시간 연결됨';
      broadcast({ type: 'status', status: streamStatus });
      const stocks = await dbAll('SELECT id, code FROM watchlist ORDER BY sort_order, id');
      const subscriptions = [...stocks.map(stock => ({ tr_id: 'H0STCNT0', tr_key: stock.code })),
        { tr_id: 'H0UPCNT0', tr_key: '0001' }, { tr_id: 'H0UPCNT0', tr_key: '1001' }];
      let index = 0;
      clearInterval(subscriptionTimer);
      subscriptionTimer = setInterval(() => {
        if (socket.readyState !== WebSocket.OPEN) return clearInterval(subscriptionTimer);
        if (index >= subscriptions.length) return clearInterval(subscriptionTimer);
        const item = subscriptions[index++];
        socket.send(JSON.stringify({
          header: { approval_key: approvalKey, custtype: 'P', tr_type: '1', 'content-type': 'utf-8' },
          body: { input: item }
        }));
      }, 100);
    });
    socket.on('message', parseKisMessage);
    socket.on('error', () => {});
    socket.on('close', () => {
      if (kisSocket !== socket) return;
      streamStatus = '실시간 연결이 끊겨 재연결 중';
      broadcast({ type: 'status', status: streamStatus });
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connectKisStream, 5000);
    });
  } catch (error) {
    streamStatus = error.message || 'KIS 실시간 연결에 실패했습니다.';
    broadcast({ type: 'status', status: streamStatus });
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connectKisStream, 10000);
  }
}

function refreshKisSubscriptions() {
  clearTimeout(reconnectTimer);
  if (kisSocket && kisSocket.readyState < WebSocket.CLOSING) kisSocket.close();
  else connectKisStream();
}

browserSockets.on('connection', socket => {
  dbAll('SELECT id, code FROM watchlist ORDER BY sort_order, id').then(stocks => {
    const quotes = stocks.map(stock => ({ id: stock.id, ...(latestQuotes.get(stock.code) || { code: stock.code }) }));
    socket.send(JSON.stringify({ type: 'snapshot', stocks: quotes, indices: [...latestIndices.values()], status: streamStatus }));
  }).catch(() => {});
});

function validateStock(body) {
  body = body || {};
  const code = String(body.code || '').trim().toUpperCase();
  const name = String(body.name || '').trim();
  const type = body.type === '주식' ? '주식' : body.type === 'ETF' ? 'ETF' : '';
  const group = body.group === 'KOSDAQ' ? 'KOSDAQ' : body.group === 'KOSPI' ? 'KOSPI' : '';
  const purchasePrice = Number(body.purchasePrice ?? 0);
  const quantity = Number(body.quantity ?? 0);
  if (!/^[A-Z0-9]{6}$/.test(code)) return { error: '종목코드는 영문 또는 숫자 6자리로 입력해 주세요.' };
  if (!name || name.length > 80) return { error: '종목명은 1~80자로 입력해 주세요.' };
  if (!type || !group) return { error: '종목 유형과 표시 그룹을 선택해 주세요.' };
  if (!Number.isFinite(purchasePrice) || purchasePrice < 0 || purchasePrice > 1000000000) return { error: '매입단가는 0~1,000,000,000원 사이로 입력해 주세요.' };
  if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 1000000000) return { error: '보유수량은 0 이상의 정수로 입력해 주세요.' };
  return { value: { code, name, type, group, purchasePrice, quantity } };
}

app.get('/api/status', (_req, res) => {
  res.json({ configured: credentialsConfigured(), provider: '한국투자증권 Open API' });
});

app.get('/api/watchlist', async (_req, res) => {
  try {
    const stocks = await dbAll('SELECT id, code, name, type, group_name AS "group", sort_order AS sortOrder, purchase_price AS purchasePrice, quantity FROM watchlist ORDER BY sort_order, id');
    res.json({ stocks });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/watchlist', async (req, res) => {
  const result = validateStock(req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  try {
    const count = await dbGet('SELECT COUNT(*) AS count FROM watchlist');
    if (count.count >= 38) return res.status(409).json({ error: '지수 2개를 포함해 실시간 구독은 최대 40개까지 가능합니다.' });
    const sortOrder = await dbGet('SELECT COALESCE(MAX(sort_order), -1) + 1 AS nextOrder FROM watchlist');
    const { code, name, type, group } = result.value;
    const inserted = await dbRun(
      'INSERT INTO watchlist (code, name, type, group_name, sort_order, purchase_price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [code, name, type, group, sortOrder.nextOrder, result.value.purchasePrice, result.value.quantity]
    );
    refreshKisSubscriptions();
    refreshRestSnapshots();
    res.status(201).json({ stock: await dbGet('SELECT id, code, name, type, group_name AS "group", sort_order AS sortOrder, purchase_price AS purchasePrice, quantity FROM watchlist WHERE id = ?', [inserted.id]) });
  } catch (error) {
    res.status(error.code === 'SQLITE_CONSTRAINT' ? 409 : 500).json({ error: error.code === 'SQLITE_CONSTRAINT' ? '이미 등록된 종목코드입니다.' : error.message });
  }
});

app.post('/api/watchlist/:id/move', async (req, res) => {
  const id = Number(req.params.id);
  const direction = req.body?.direction;
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: '잘못된 종목 ID입니다.' });
  if (direction !== 'up' && direction !== 'down') return res.status(400).json({ error: '이동 방향은 up 또는 down이어야 합니다.' });

  try {
    const target = await dbGet('SELECT id, group_name, sort_order FROM watchlist WHERE id = ?', [id]);
    if (!target) return res.status(404).json({ error: '종목을 찾을 수 없습니다.' });
    const siblings = await dbAll(
      'SELECT id, sort_order FROM watchlist WHERE group_name = ? ORDER BY sort_order, id',
      [target.group_name]
    );
    const position = siblings.findIndex(stock => stock.id === id);
    const neighbor = siblings[position + (direction === 'up' ? -1 : 1)];
    if (!neighbor) return res.status(409).json({ error: '해당 그룹에서 더 이동할 수 없습니다.' });

    await dbRun(
      'UPDATE watchlist SET sort_order = CASE id WHEN ? THEN ? WHEN ? THEN ? END WHERE id IN (?, ?)',
      [target.id, neighbor.sort_order, neighbor.id, target.sort_order, target.id, neighbor.id]
    );
    const stocks = await dbAll('SELECT id, code, name, type, group_name AS "group", sort_order AS sortOrder, purchase_price AS purchasePrice, quantity FROM watchlist ORDER BY sort_order, id');
    res.json({ stocks });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/watchlist/:id', async (req, res) => {
  const id = Number(req.params.id);
  const result = validateStock(req.body);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: '잘못된 종목 ID입니다.' });
  if (result.error) return res.status(400).json({ error: result.error });
  try {
    const { code, name, type, group, purchasePrice, quantity } = result.value;
    const updated = await dbRun(
      'UPDATE watchlist SET code = ?, name = ?, type = ?, group_name = ?, purchase_price = ?, quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [code, name, type, group, purchasePrice, quantity, id]
    );
    if (!updated.changes) return res.status(404).json({ error: '종목을 찾을 수 없습니다.' });
    refreshKisSubscriptions();
    refreshRestSnapshots();
    res.json({ stock: await dbGet('SELECT id, code, name, type, group_name AS "group", sort_order AS sortOrder, purchase_price AS purchasePrice, quantity FROM watchlist WHERE id = ?', [id]) });
  } catch (error) {
    res.status(error.code === 'SQLITE_CONSTRAINT' ? 409 : 500).json({ error: error.code === 'SQLITE_CONSTRAINT' ? '이미 등록된 종목코드입니다.' : error.message });
  }
});

app.delete('/api/watchlist/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: '잘못된 종목 ID입니다.' });
  try {
    const deleted = await dbRun('DELETE FROM watchlist WHERE id = ?', [id]);
    if (!deleted.changes) return res.status(404).json({ error: '종목을 찾을 수 없습니다.' });
    refreshKisSubscriptions();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

initializeDatabase().then(() => {
  server.listen(PORT, () => {
    console.log(`Stock dashboard is running at http://localhost:${PORT}`);
    refreshRestSnapshots();
    setInterval(refreshRestSnapshots, 5 * 60 * 1000);
    connectKisStream();
  });
}).catch((error) => {
  console.error('SQLite initialization failed:', error);
  process.exitCode = 1;
});
