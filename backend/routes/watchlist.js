import express from 'express';
import {
   createWatchlistItem,
   deleteWatchlistItem,
   getWatchlist,
   moveWatchlistItem,
   updateWatchlistItem,
} from '../controllers/watchlist.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router({ mergeParams: true });

router.route('/')
   .get(protect, getWatchlist)
   .post(protect, createWatchlistItem);

router.post('/:id/move', protect, moveWatchlistItem);

router.route('/:id')
   .put(protect, updateWatchlistItem)
   .delete(protect, deleteWatchlistItem);

export default router;
