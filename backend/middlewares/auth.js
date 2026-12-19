import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/user.js';

const verifyTokenAndLoadUser = async (token) => {
   const decoded = jwt.verify(token, process.env.JWT_SECRET);
   const user = await User.findById(decoded.id).select('-password');
   return user || null;
};

const protect = asyncHandler(async (req, res, next) => {
   let token;

   if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      try {
         token = req.headers.authorization.split(' ')[1];
         const user = await verifyTokenAndLoadUser(token);
         if (!user) {
            res.status(401);
            throw new Error('Not authorized, user not found');
         }
         req.user = user;
         return next();
      } catch (error) {
         res.status(401);
         throw new Error('Not authorized, token failed');
      }
   }

   res.status(401);
   throw new Error('Not authorized, no token');
});

export { protect, verifyTokenAndLoadUser };
