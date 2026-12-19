# 마켓 노트

코스피·코스닥 지수와 관심 종목 시세를 조회하고, 관심 목록을 웹에서 관리하는 Node.js + Express 사이트입니다. 목록은 SQLite에 저장되며 기본 목록은 처음 DB를 만들 때만 등록됩니다. 장중 시세는 한국투자증권 [실시간 WebSocket 예제](https://github.com/koreainvestment/open-trading-api/blob/main/examples_user/domestic_stock/domestic_stock_functions_ws.py)를 참고해 서버에서 구독하고 브라우저로 중계합니다. 서버 시작 시와 5분마다 REST 현재가를 받아 마지막 가격을 채우므로 장 마감 후에도 종가 기준 시세를 표시합니다.

## 실행 방법

1. [KIS Developers](https://apiportal.koreainvestment.com/)에서 앱 키와 앱 시크릿을 발급합니다.
2. 프로젝트 폴더에서 `npm install`을 실행합니다.
3. `.env.example`을 `.env`로 복사한 다음 `KIS_APP_KEY`, `KIS_APP_SECRET`을 입력합니다. 선택 항목 `KIS_WS_URL`로 WebSocket 주소를 지정할 수도 있습니다.
4. `npm run build:css`로 Tailwind CSS를 빌드합니다.
5. `npm start`를 실행하고 `http://localhost:3000`에 접속합니다.

CSS 작업 중 자동 빌드는 별도 터미널에서 `npm run watch:css`로 실행할 수 있습니다. DB 파일은 `data/stocks.sqlite`에 생성됩니다.

모의투자 계정은 `.env`에서 `KIS_BASE_URL=https://openapivts.koreainvestment.com:29443`로 설정하세요. 기본 WebSocket 주소는 실전 `ws://ops.koreainvestment.com:21000`, 모의 `ws://ops.koreainvestment.com:31000`으로 선택됩니다.

## API

- `GET /api/status`: 앱 키 설정 여부 확인
- `WS /ws`: 관심 종목 실시간 시세와 코스피·코스닥 지수 스트림 및 가격 스냅샷 전달
- `GET /api/watchlist`: 관리 목록 조회
- `POST /api/watchlist`: 종목 추가 (`code`, `name`, `type`, `group`)
- `POST /api/watchlist/:id/move`: 같은 표시 그룹 안에서 순서 이동 (`direction: "up" | "down"`)
- `PUT /api/watchlist/:id`: 종목 정보 수정
- `DELETE /api/watchlist/:id`: 종목 삭제

페이지의 **종목 관리** 영역에서 목록과 종목별 매입단가·보유수량을 추가·수정·삭제할 수 있고, 각 그룹 안에서 위아래 버튼으로 표시 순서를 바꿀 수 있습니다. 변경된 순서는 SQLite에 저장되며 대시보드 카드에도 같은 순서로 반영됩니다. 보유 수량이 입력된 종목은 현재가 기준 평가금액과 평가손익을 보여주며, 상단 포트폴리오 요약에는 총 매입금액·평가금액·손익·수익률이 표시됩니다. 종목코드는 6자리 영문 또는 숫자, 표시 그룹은 KOSPI 또는 KOSDAQ입니다. 브라우저는 Express 서버에 WebSocket으로 연결하며 KIS 인증정보는 서버에만 보관됩니다. 종목 현재가는 KIS 현재가 API로 주기적으로 보충하며 WebSocket 새 체결가가 들어오면 즉시 갱신합니다. 따라서 장 마감 후에도 마지막 종가를 확인할 수 있습니다. 한국투자증권의 연결당 실시간 구독 한도에 맞춰 관심 종목과 지수 총 구독 수를 관리하세요.
