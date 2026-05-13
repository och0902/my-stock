import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/user.js';
import Trader from '../models/trader.js';

const protect = asyncHandler(async (req, res, next) => {
   let token;

   if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      try {
         // Get token from header
         token = req.headers.authorization.split(' ')[1];

         const decoded = jwt.verify(token, process.env.JWT_SECRET);

         // Get user from token
         req.user = await User.findById(decoded.id).select('-password');
         next();
      } catch (error) {
         console.error(error);
         res.status(401);
         throw new Error('Not authorized, token failed');
      }
   }

   if (!token) {
      res.status(401);
      throw new Error('Not authorized, no token');
   }
});


// @desc    트레이더 소유권 확인 미들웨어
// @access  Private
// 이 미들웨어는 req.params.traderId를 가정함
const checkTraderOwnershipMiddleware = asyncHandler(async (req, res, next) => {
   // protect 미들웨어가 먼저 실행되어 req.user가 설정되어 있다고 가정함
   if (!req.user) {
      res.status(401);
      throw new Error('Not authorized, user not found');
   }

   const traderId = req.params.traderId; // req.params에서 traderId를 직접 가져옴

   const trader = await Trader.findById(traderId);

   if (!trader) {
      res.status(404);
      throw new Error('Trader not found');
   }

   // 투자자의 소유주가 현재 로그인한 사용자와 일치하는지 확인
   if (trader.user.toString() !== req.user._id.toString()) {
      res.status(403); // Forbidden
      throw new Error('Not authorized to access this trader');
   }

   next(); // 소유권 확인이 완료되면 다음 미들웨어 또는 라우트 핸들러로 전달
});

export {
   protect, checkTraderOwnershipMiddleware
}; 