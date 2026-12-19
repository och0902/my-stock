const stockSections = document.querySelector('#stock-sections');
const managementRows = document.querySelector('#management-rows');
const notice = document.querySelector('#notice');
const stockForm = document.querySelector('#stock-form');
let watchlist = [];
let currentQuotes = [];
let currentIndices = [];
let quoteSocket;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function formatNumber(value, digits = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? new Intl.NumberFormat('ko-KR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(number) : '—';
}

function won(value) {
  return `${formatNumber(value)}원`;
}

function signedWon(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return `${number > 0 ? '+' : ''}${won(number)}`;
}

function updatePortfolio(quotes) {
  const quoteById = new Map(quotes.map(quote => [quote.id, quote]));
  const holdings = watchlist.filter(stock => Number(stock.quantity) > 0);
  const invested = holdings.reduce((sum, stock) => sum + Number(stock.purchasePrice || 0) * Number(stock.quantity), 0);
  const unpriced = holdings.filter(stock => {
    const quote = quoteById.get(stock.id);
    return quote?.code !== stock.code || !Number.isFinite(Number(quote?.price));
  });
  const complete = unpriced.length === 0;
  const marketValue = complete ? holdings.reduce((sum, stock) => sum + Number(quoteById.get(stock.id)?.price || 0) * Number(stock.quantity), 0) : NaN;
  const profit = complete ? marketValue - invested : NaN;
  const rate = complete && invested > 0 ? profit / invested * 100 : NaN;
  document.querySelector('#holding-count').innerHTML = `${holdings.length}<span>개</span>`;
  document.querySelector('#invested-total').textContent = won(invested);
  document.querySelector('#market-total').textContent = complete ? won(marketValue) : '—';
  document.querySelector('#profit-total').textContent = signedWon(profit);
  document.querySelector('#portfolio-return').textContent = Number.isFinite(rate) ? `(${rate > 0 ? '+' : ''}${formatNumber(rate, 2)}%)` : '—';
  const profitMetric = document.querySelector('.portfolio-profit');
  profitMetric.classList.toggle('up', Number.isFinite(profit) && profit > 0);
  profitMetric.classList.toggle('down', Number.isFinite(profit) && profit < 0);
  document.querySelector('#portfolio-status').textContent = holdings.length === 0
    ? '종목 관리에서 매입단가와 수량을 입력하세요.'
    : unpriced.length > 0 ? `시세 미확인 ${unpriced.length}개 종목이 있어 평가 합계를 표시하지 않습니다.` : '현재가 기준 · 실현손익 및 수수료 제외';
}

function showNotice(message, kind = 'error') {
  notice.textContent = message;
  notice.className = `notice ${kind === 'success' ? 'notice-success' : ''}`;
  notice.hidden = false;
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers }
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || '요청을 처리하지 못했습니다.');
  return data;
}

function renderIndices(indices) {
  for (const name of ['KOSPI', 'KOSDAQ']) {
    const quote = indices.find(item => item.name === name);
    const price = document.querySelector(`#${name.toLowerCase()}-price`);
    const change = document.querySelector(`#${name.toLowerCase()}-change`);
    if (!quote) {
      price.textContent = '—';
      change.textContent = '지수 정보를 불러오지 못했습니다.';
      change.className = 'index-change';
      continue;
    }
    const delta = Number(quote.change);
    const sign = delta > 0 ? '+' : '';
    const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
    price.textContent = formatNumber(quote.price, 2);
    change.textContent = `${sign}${formatNumber(delta, 2)} (${sign}${formatNumber(quote.changeRate, 2)}%)`;
    change.className = `index-change ${direction}`;
  }
}

function renderStocks(quotes = currentQuotes) {
  currentQuotes = quotes;
  const quoteById = new Map(quotes.map(quote => [quote.id, quote]));
  updatePortfolio(quotes);
  const groups = [
    { id: 'KOSPI', title: 'KOSPI', description: '코스피 중심 관심 종목과 ETF' },
    { id: 'KOSDAQ', title: 'KOSDAQ', description: '코스닥 시장 투자 ETF' }
  ];
  stockSections.innerHTML = groups.map(group => {
    const members = watchlist.filter(stock => stock.group === group.id);
    if (!members.length) return '';
    const cards = members.map((stock, index) => {
      const storedQuote = quoteById.get(stock.id);
      const quote = storedQuote?.code === stock.code ? storedQuote : undefined;
      const price = quote?.price;
      const delta = Number(quote?.change);
      const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
      const sign = delta > 0 ? '+' : '';
      const quantity = Number(stock.quantity || 0);
      const purchasePrice = Number(stock.purchasePrice || 0);
      const cost = purchasePrice * quantity;
      const positionValue = Number.isFinite(Number(price)) ? Number(price) * quantity : NaN;
      const positionProfit = quantity > 0 && Number.isFinite(positionValue) ? positionValue - cost : NaN;
      const positionReturn = cost > 0 && Number.isFinite(positionProfit) ? positionProfit / cost * 100 : NaN;
      const positionDirection = positionProfit > 0 ? 'up' : positionProfit < 0 ? 'down' : 'flat';
      const markColor = stock.type === '주식' ? (stock.code === '005930' ? 'blue' : 'violet') : 'green';
      const mark = stock.type === '주식' ? stock.name.slice(0, 1) : 'E';
      return `<article class="stock-card" style="--card-index:${index}">
        <div class="card-top"><div class="company"><span class="company-mark ${markColor}">${escapeHtml(mark)}</span><div><h3>${escapeHtml(stock.name)}</h3><div class="company-code">${escapeHtml(stock.code)} <span>·</span> ${escapeHtml(stock.type)}</div></div></div><span class="type-pill">${escapeHtml(stock.type)}</span></div>
        <div class="price-block"><div class="price-line"><span class="price">${formatNumber(price)}</span>${Number.isFinite(Number(price)) ? `<span class="currency">${quote.source === 'rest' ? '종가' : '실시간'}</span>` : ''}</div>
          <div class="change ${quote ? direction : 'flat'}">${quote ? `<span class="change-arrow">${direction === 'up' ? '▲' : direction === 'down' ? '▼' : '—'}</span><span>${sign}${formatNumber(delta)}</span><span class="change-rate">(${sign}${formatNumber(quote.changeRate, 2)}%)</span><span class="change-caption">전일 대비</span>` : '<span>시세 조회 대기</span>'}</div>
        </div><div class="holding-summary"><div class="holding-details"><span>보유 ${formatNumber(quantity)}주 · 매입단가 ${won(purchasePrice)}</span><strong>평가금액 ${quantity > 0 ? won(positionValue) : '—'}</strong></div><div class="holding-profit ${positionDirection}"><span>평가손익</span><strong>${quantity > 0 ? signedWon(positionProfit) : '—'}</strong><small>${Number.isFinite(positionReturn) ? `(${positionReturn > 0 ? '+' : ''}${formatNumber(positionReturn, 2)}%)` : '수량·시세 입력 필요'}</small></div></div><div class="card-divider"></div><div class="stats">
          <div class="stat"><span>시가</span><strong>${formatNumber(quote?.open)}${quote ? '<small>원</small>' : ''}</strong></div><div class="stat"><span>고가</span><strong>${formatNumber(quote?.high)}${quote ? '<small>원</small>' : ''}</strong></div><div class="stat"><span>저가</span><strong>${formatNumber(quote?.low)}${quote ? '<small>원</small>' : ''}</strong></div><div class="stat"><span>거래량</span><strong>${formatNumber(quote?.volume)}${quote ? '<small>주</small>' : ''}</strong></div>
        </div></article>`;
    }).join('');
    return `<section class="market-section"><div class="section-heading"><div><h2>${group.title}</h2><p>${group.description}</p></div><span class="section-count">${String(members.length).padStart(2, '0')} 종목</span></div><div class="stock-grid">${cards}</div></section>`;
  }).join('');
  document.querySelector('#watch-count').textContent = `${watchlist.length}개`;
  const eyebrowCount = document.querySelector('.eyebrow-count');
  if (eyebrowCount) eyebrowCount.textContent = String(watchlist.length).padStart(2, '0');
}

function renderManagement() {
  document.querySelector('#manager-count').textContent = `${watchlist.length}개`;
  const groups = [{ id: 'KOSPI', label: 'KOSPI' }, { id: 'KOSDAQ', label: 'KOSDAQ' }];
  managementRows.innerHTML = groups.map(group => {
    const stocks = watchlist.filter(stock => stock.group === group.id);
    if (!stocks.length) return '';
    return `<section class="management-group"><h3>${group.label}</h3>${stocks.map((stock, index) => `<div class="management-row">
      <div class="management-name"><strong>${escapeHtml(stock.name)}</strong><span>${escapeHtml(stock.code)} · ${escapeHtml(stock.type)} · 매입 ${won(stock.purchasePrice)} × ${formatNumber(stock.quantity)}주</span></div>
      <div class="row-actions"><button class="text-button move-stock" type="button" data-id="${stock.id}" data-direction="up" aria-label="${escapeHtml(stock.name)} 위로 이동" ${index === 0 ? 'disabled' : ''}>↑</button><button class="text-button move-stock" type="button" data-id="${stock.id}" data-direction="down" aria-label="${escapeHtml(stock.name)} 아래로 이동" ${index === stocks.length - 1 ? 'disabled' : ''}>↓</button><button class="text-button edit-stock" type="button" data-id="${stock.id}">수정</button><button class="text-button delete-button delete-stock" type="button" data-id="${stock.id}">삭제</button></div>
    </div>`).join('')}</section>`;
  }).join('') || '<p class="empty-list">등록된 종목이 없습니다.</p>';
}

async function loadWatchlist() {
  const data = await api('/api/watchlist');
  watchlist = data.stocks;
  renderManagement();
  renderStocks();
}

function formatUpdateTime(value = new Date()) {
  return new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(value));
}

function connectQuoteSocket() {
  if (quoteSocket && [WebSocket.CONNECTING, WebSocket.OPEN].includes(quoteSocket.readyState)) return;
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  quoteSocket = new WebSocket(`${protocol}//${location.host}/ws`);
  quoteSocket.addEventListener('message', event => {
    let message;
    try { message = JSON.parse(event.data); } catch (_) { return; }
    if (message.type === 'snapshot') {
      currentQuotes = message.stocks || [];
      currentIndices = message.indices || [];
      renderIndices(currentIndices);
      renderStocks(currentQuotes);
      const lastStockUpdate = currentQuotes.map(quote => quote.updatedAt).filter(Boolean).sort().at(-1);
      if (lastStockUpdate) document.querySelector('#updated-at').textContent = formatUpdateTime(lastStockUpdate);
    }
    if (message.type === 'stock') {
      const existing = currentQuotes.findIndex(quote => quote.id === message.stock.id);
      if (existing >= 0) currentQuotes[existing] = { ...currentQuotes[existing], ...message.stock };
      else currentQuotes.push(message.stock);
      renderStocks();
      document.querySelector('#updated-at').textContent = formatUpdateTime(message.stock.updatedAt);
    }
    if (message.type === 'index') {
      const existing = currentIndices.findIndex(index => index.name === message.index.name);
      if (existing >= 0) currentIndices[existing] = message.index;
      else currentIndices.push(message.index);
      renderIndices(currentIndices);
    }
    if (message.type === 'status') {
      if (message.status === '실시간 연결됨') notice.hidden = true;
      else showNotice(message.status);
    }
  });
  quoteSocket.addEventListener('close', () => {
    window.setTimeout(connectQuoteSocket, 3000);
  });
  quoteSocket.addEventListener('error', () => quoteSocket.close());
}

function resetForm() {
  stockForm.reset();
  document.querySelector('#stock-id').value = '';
  document.querySelector('#save-stock').textContent = '종목 추가';
  document.querySelector('#cancel-edit').hidden = true;
}

stockForm.addEventListener('submit', async event => {
  event.preventDefault();
  const id = document.querySelector('#stock-id').value;
  const body = {
    code: document.querySelector('#stock-code').value,
    name: document.querySelector('#stock-name').value,
    type: document.querySelector('#stock-type').value,
    group: document.querySelector('#stock-group').value,
    purchasePrice: document.querySelector('#stock-purchase-price').value,
    quantity: document.querySelector('#stock-quantity').value
  };
  const button = document.querySelector('#save-stock');
  button.disabled = true;
  try {
    await api(id ? `/api/watchlist/${id}` : '/api/watchlist', { method: id ? 'PUT' : 'POST', body: JSON.stringify(body) });
    resetForm();
    await loadWatchlist();
    connectQuoteSocket();
    showNotice(id ? '종목 정보를 수정했습니다.' : '종목을 추가했습니다.', 'success');
  } catch (error) {
    showNotice(error.message);
  } finally {
    button.disabled = false;
  }
});

managementRows.addEventListener('click', async event => {
  const editButton = event.target.closest('.edit-stock');
  const deleteButton = event.target.closest('.delete-stock');
  const moveButton = event.target.closest('.move-stock');
  if (moveButton && !moveButton.disabled) {
    try {
      const moved = await api(`/api/watchlist/${moveButton.dataset.id}/move`, {
        method: 'POST', body: JSON.stringify({ direction: moveButton.dataset.direction })
      });
      watchlist = moved.stocks;
      renderManagement();
      renderStocks();
    } catch (error) {
      showNotice(error.message);
    }
    return;
  }
  if (editButton) {
    const stock = watchlist.find(item => item.id === Number(editButton.dataset.id));
    if (!stock) return;
    document.querySelector('#stock-id').value = stock.id;
    document.querySelector('#stock-code').value = stock.code;
    document.querySelector('#stock-name').value = stock.name;
    document.querySelector('#stock-type').value = stock.type;
    document.querySelector('#stock-group').value = stock.group;
    document.querySelector('#stock-purchase-price').value = stock.purchasePrice ?? 0;
    document.querySelector('#stock-quantity').value = stock.quantity ?? 0;
    document.querySelector('#save-stock').textContent = '수정 저장';
    document.querySelector('#cancel-edit').hidden = false;
    document.querySelector('#stock-code').focus();
  }
  if (deleteButton) {
    const stock = watchlist.find(item => item.id === Number(deleteButton.dataset.id));
    if (!stock || !window.confirm(`${stock.name}을(를) 관심 종목에서 삭제할까요?`)) return;
    try {
      await api(`/api/watchlist/${stock.id}`, { method: 'DELETE' });
      await loadWatchlist();
      connectQuoteSocket();
      showNotice('종목을 삭제했습니다.', 'success');
    } catch (error) {
      showNotice(error.message);
    }
  }
});

document.querySelector('#cancel-edit').addEventListener('click', resetForm);
document.querySelector('#today-label').textContent = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
}).format(new Date());

async function initializePage() {
  try {
    await loadWatchlist();
    connectQuoteSocket();
  } catch (error) {
    showNotice(error.message);
  }
}

initializePage();
