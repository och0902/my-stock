import jwt from 'jsonwebtoken';

const generateToken = (id) => {
   return jwt.sign(
      { id }, // 토큰에 포함될 payload (사용자 ID)
      process.env.JWT_SECRET, // `.env` 파일에 정의된 JWT 비밀 키
      {
         expiresIn: '30d', // 토큰 만료 기간 (예: 30일)
      }
   );
};

export default generateToken;