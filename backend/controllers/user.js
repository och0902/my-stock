import asyncHandler from 'express-async-handler';
import User from '../models/user.js';
import generateToken from '../config/generate-token.js';
import { ensureDefaultWatchlistForUser } from './watchlist.js';

// @desc    Register new user
// @route   POST /api/users
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
   const { name, email, password } = req.body;

   if (!name || !email || !password) {
      res.status(400);
      throw new Error('모든 필수 항목을 입력해 주세요.');
   }

   const normalizedEmail = String(email).trim().toLowerCase();
   const userExists = await User.findOne({ email: normalizedEmail });
   if (userExists) {
      res.status(400);
      throw new Error('이미 등록된 이메일입니다.');
   }

   const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
   });

   if (user) {
      await ensureDefaultWatchlistForUser(user);
      res.status(201).json({
         _id: user._id,
         name: user.name,
         email: user.email,
         token: generateToken(user._id),
      });
   } else {
      res.status(400);
      throw new Error('유효하지 않은 사용자 정보입니다.');
   }
});

// @desc    Authenticate a user
// @route   POST /api/users/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
   const { email, password } = req.body;
   const normalizedEmail = String(email || '').trim().toLowerCase();

   const user = await User.findOne({ email: normalizedEmail });

   if (user && (await user.matchPassword(password))) {
      res.json({
         _id: user._id,
         name: user.name,
         email: user.email,
         token: generateToken(user._id),
      });
   } else {
      res.status(401);
      throw new Error('이메일 또는 비밀번호가 올바르지 않습니다.');
   }
});

// @desc    Get current user data
// @route   GET /api/users/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
   res.status(200).json(req.user);
});

export { registerUser, loginUser, getMe };
