# My Stock Frontend

React 18과 Vite 기반의 한국투자증권(KIS) 주식 관심종목 웹 앱 프론트엔드입니다. 로그인한 사용자는 관심종목 시세와 보유 자산 요약을 확인하고, 종목과 자산 이력을 관리할 수 있습니다.

## 주요 화면

- `/`: 로그인
- `/register`: 회원가입
- `/dashboard`: KOSPI·KOSDAQ 관심종목, 시세 및 보유 자산 요약
- `/watchlist-details`: 관심종목 상세 정보
- `/asset-valuation-history`: 자산 평가액 이력

로그인과 회원가입 화면은 공개 경로입니다. 나머지 화면은 로그인 토큰이 있어야 접근할 수 있으며, 인증되지 않은 경우 로그인 화면으로 이동합니다. 이미 로그인한 상태로 공개 경로에 접근하면 대시보드로 이동합니다.

## 기술 구성

- React 18, React DOM 18
- Vite 7, React Router 7
- Tailwind CSS 3, Heroicons
- Axios, date-fns

## 요구 사항

- Node.js 18 이상
- 실행 중인 백엔드 API와 MongoDB, KIS API 설정

백엔드 환경 변수와 서버 실행 방법은 [백엔드 README](../backend/README.md)를 참고하세요.

## 환경 변수

`VITE_API_BASE_URL`은 브라우저가 호출할 API의 기본 경로입니다. 기본값은 `/api`이며, 개발 중에는 Vite 프록시가 요청을 백엔드로 전달하고 배포 환경에서는 Nginx가 `/api/` 및 `/api/ws`를 백엔드로 전달합니다.

```dotenv
VITE_API_BASE_URL=/api
```

필요하면 `.env` 파일에 값을 지정할 수 있습니다. Vite 환경 변수는 빌드 시 프론트엔드 코드에 반영됩니다.

## 로컬 개발

```bash
npm install
npm run dev
```

Vite 개발 서버는 기본적으로 `http://localhost:5173`에서 실행됩니다. 프록시 대상은 [vite.config.js](vite.config.js)에서 설정합니다. API 요청과 실시간 WebSocket 연결을 사용하려면 백엔드도 함께 실행해야 합니다.

## 빌드 및 미리보기

```bash
npm run build
npm run preview
```

빌드 결과는 `dist/`에 생성됩니다. 배포 설정에서는 PM2가 해당 폴더를 포트 `5340`으로 서빙하며, 루트의 `my-stock.conf`가 프론트엔드와 백엔드 요청을 각각 프록시합니다.

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | Vite 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 생성 |
| `npm run preview` | 빌드 결과 로컬 미리보기 |
| `npm run lint` | ESLint 검사 |
