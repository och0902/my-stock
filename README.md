# My Stock (261222)

`250604`의 전체 프로젝트 구조(Express + MongoDB/Mongoose + JWT 로그인 + React/Vite/Tailwind v3/Heroicons + Nginx)에 `261219`의 한국투자증권(KIS) 실시간 시세·지수 조회 및 관심종목 관리 기능을 통합·리팩토링한 버전입니다.

## 구조

- `backend/`: Express(ESM), MongoDB(Mongoose), JWT 인증, KIS Open API(REST 스냅샷 + 실시간 WebSocket), 브라우저 중계 WebSocket(`/api/ws`)
- `frontend/`: React 18, Vite 5, React Router 6, Tailwind CSS v3, Heroicons
- `my-stock.conf`: `my-stock.ystory52.com` Nginx 설정 (`/` → `localhost:5340`, `/api/` 및 `/api/ws` → `localhost:5341`)
- `ecosystem.config.js`: PM2 프로세스 설정 (`my-stock-frontend`: `5340`, `my-stock-backend`: `5341`)

## 인증 및 진입 흐름

1. `/` 접속 시 로그인 화면 표시 (로그인된 경우 `/dashboard`로 이동)
2. `/register`에서 회원가입 (기본 관심 종목 18개 자동 생성)
3. 기존 `250604` 사용자도 최초 `/api/watchlist` 조회 시 기본 관심 종목 18개가 1회 자동 생성됨
4. 로그인 성공 시 `/dashboard`로 이동하며, 인증된 JWT 토큰으로 REST API 및 `/api/ws?token=...` 실시간 시세 스트림에 연결됨

## 실행 방법

### Backend
```bash
cd backend
npm install
# .env.example을 참고해 .env 작성 (PORT, MONGO_URI, JWT_SECRET, KIS_APP_KEY, KIS_APP_SECRET, KIS_BASE_URL)
npm start
```

### PM2 배포 실행
```bash
# 프론트엔드 빌드 후 루트(261222/)에서 PM2 실행
cd frontend && npm run build && cd ..
pm2 start ecosystem.config.js
pm2 save
```

### Frontend (개발 서버)
```bash
cd frontend
npm install
npm run dev     # 개발 서버 (localhost:5173 -> /api 및 /api/ws 프록시)
npm run build   # 배포 빌드 (dist/)
```
