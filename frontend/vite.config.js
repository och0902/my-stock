import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // port: 5173 // 개발 서버 포트 (기본값은 5173 또는 3000 등)
    proxy: {
      '/api': {
        target: 'http://localhost:5310', // 백엔드 Express 서버가 실행되는 주소와 포트
        changeOrigin: true, // 호스트 헤더를 백엔드 서버의 주소로 변경
        secure: false, // HTTPS가 아닌 HTTP 백엔드로 프록시할 때 필요
        // rewrite: (path) => path.replace(/^\/api/, '/api'), // /api 접두사를 유지 (proxy_pass http://localhost:5310/ 와 동일)
      },
    },
  },
  build: {
    outDir: 'dist', // 빌드 결과물이 frontend/dist에 생성되도록 확인
  }
});
