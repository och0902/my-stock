# My Stock Backend

## 주요 API

- `POST /api/users`: 회원가입 (JWT 발급 + 기본 관심종목 18개 자동 생성)
- `POST /api/users/login`: 로그인 (JWT 발급)
- `GET /api/users/me`: 내 정보 조회 (Bearer JWT)
- `GET /api/status`: KIS 앱키 설정 여부 확인 (Bearer JWT)
- `GET /api/watchlist`: 사용자별 관심종목 조회 (Bearer JWT)
- `POST /api/watchlist`: 관심종목 추가 (사용자당 최대 38개)
- `PUT /api/watchlist/:id`: 관심종목 수정
- `DELETE /api/watchlist/:id`: 관심종목 삭제
- `POST /api/watchlist/:id/move`: 같은 그룹(KOSPI/KOSDAQ) 내 순서 이동 (`{ direction: "up" | "down" }`)
- `WS /api/ws?token=<JWT>`: 실시간 관심종목 체결가·KOSPI/KOSDAQ 지수 스트림

## 실행

```bash
npm install
npm start
```
