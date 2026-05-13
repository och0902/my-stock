// 존재하지 않는 라우트(404 Not Found)를 처리하는 미들웨어
const notFound = (req, res, next) => {
   const error = new Error(`Not Found - ${req.originalUrl}`);
   res.status(404); // 상태 코드를 404로 설정
   next(error); // 다음 오류 처리 미들웨어로 오류 전달
};

// 모든 오류를 중앙에서 처리하는 미들웨어
const errorHandler = (err, req, res, next) => {
   // Express가 이미 응답 헤더를 보냈는지 확인
   // 응답이 이미 시작된 경우, 다음 미들웨어로 오류를 전달
   if (res.headersSent) {
      return next(err);
   };

   // 기본 상태 코드를 500 (Internal Server Error)으로 설정
   // 만약 응답 객체에 이미 상태 코드가 설정되어 있다면 그 코드를 사용
   const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
   res.status(statusCode); // 오류 상태 코드를 설정

   // JSON 형식으로 오류 응답 전송
   res.json({
      message: err.message, // 오류 메시지
      // 개발 환경일 경우에만 스택 트레이스를 포함 (보안상 프로덕션에서는 제외)
      stack: process.env.NODE_ENV === 'production' ? null : err.stack,
   });
};

export { 
   notFound, errorHandler
};