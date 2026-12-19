import express from 'express';
import { registerUser, loginUser, getMe } from '../controllers/user.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router({ mergeParams: true });

router.post('/', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getMe);

export default router;
