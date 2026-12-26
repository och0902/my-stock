import mongoose from 'mongoose';
import asyncHandler from 'express-async-handler';
import User from '../models/user.js';
import Watchlist from '../models/watchlist.js';
import { DEFAULT_STOCKS } from '../utils/default-stocks.js';
import { credentialsConfigured } from '../utils/kis-api.js';
import {
   refreshKisSubscriptions,
   refreshSingleStockSnapshot,
   syncUserClientCodes,
} from '../utils/kis-stream.js';
import {
   MAX_WATCHLIST_PER_USER,
   validateWatchlistInput,
} from '../utils/watchlist-validation.js';

export async function ensureDefaultWatchlistForUser(user) {
   if (!user || user.watchlistSeeded) return false;

   const existingCount = await Watchlist.countDocuments({ user: user._id });
   if (existingCount === 0) {
      const docs = DEFAULT_STOCKS.map((stock) => ({
         user: user._id,
         ...stock,
      }));
      await Watchlist.insertMany(docs, { ordered: false }).catch(() => {});
   }

   await User.updateOne({ _id: user._id }, { $set: { watchlistSeeded: true } });
   user.watchlistSeeded = true;
   return true;
}

async function listUserWatchlist(userId) {
   const items = await Watchlist.find({ user: userId }).sort({ sortOrder: 1, createdAt: 1, _id: 1 });
   return items.map((item) => item.toClientJSON());
}

// @desc    Get KIS API configuration status
// @route   GET /api/status
// @access  Private
const getStatus = asyncHandler(async (_req, res) => {
   res.json({
      configured: credentialsConfigured(),
      provider: '한국투자증권 Open API',
   });
});

// @desc    Get current user's watchlist
// @route   GET /api/watchlist
// @access  Private
const getWatchlist = asyncHandler(async (req, res) => {
   const seeded = await ensureDefaultWatchlistForUser(req.user);
   if (seeded) {
      await syncUserClientCodes(req.user._id);
      refreshKisSubscriptions();
   }
   const stocks = await listUserWatchlist(req.user._id);
   res.json({ stocks });
});

// @desc    Add a stock to current user's watchlist
// @route   POST /api/watchlist
// @access  Private
const createWatchlistItem = asyncHandler(async (req, res) => {
   const result = validateWatchlistInput(req.body);
   if (result.error) {
      res.status(400);
      throw new Error(result.error);
   }

   const count = await Watchlist.countDocuments({ user: req.user._id });
   if (count >= MAX_WATCHLIST_PER_USER) {
      res.status(409);
      throw new Error(`지수 2개를 포함해 실시간 구독은 최대 ${MAX_WATCHLIST_PER_USER + 2}개까지 가능합니다.`);
   }

   const lastItem = await Watchlist.findOne({ user: req.user._id }).sort({ sortOrder: -1 }).select('sortOrder').lean();
   const nextOrder = lastItem ? lastItem.sortOrder + 1 : 0;

   try {
      const created = await Watchlist.create({
         user: req.user._id,
         ...result.value,
         sortOrder: nextOrder,
      });

      await syncUserClientCodes(req.user._id);
      refreshKisSubscriptions();
      refreshSingleStockSnapshot(created.code);

      res.status(201).json({ stock: created.toClientJSON() });
   } catch (error) {
      if (error.code === 11000) {
         res.status(409);
         throw new Error('이미 등록된 종목코드입니다.');
      }
      throw error;
   }
});

// @desc    Move a watchlist item up or down within its group
// @route   POST /api/watchlist/:id/move
// @access  Private
const moveWatchlistItem = asyncHandler(async (req, res) => {
   const { id } = req.params;
   const direction = req.body?.direction;

   if (!mongoose.isValidObjectId(id)) {
      res.status(400);
      throw new Error('잘못된 종목 ID입니다.');
   }
   if (direction !== 'up' && direction !== 'down') {
      res.status(400);
      throw new Error('이동 방향은 up 또는 down이어야 합니다.');
   }

   const target = await Watchlist.findOne({ _id: id, user: req.user._id });
   if (!target) {
      res.status(404);
      throw new Error('종목을 찾을 수 없습니다.');
   }

   const siblings = await Watchlist.find({ user: req.user._id, group: target.group }).sort({
      sortOrder: 1,
      createdAt: 1,
      _id: 1,
   });

   const position = siblings.findIndex((item) => item._id.equals(target._id));
   const neighborIndex = position + (direction === 'up' ? -1 : 1);
   const neighbor = siblings[neighborIndex];

   if (!neighbor) {
      res.status(409);
      throw new Error('해당 그룹에서 더 이동할 수 없습니다.');
   }

   const targetOrder = target.sortOrder;
   const neighborOrder = neighbor.sortOrder;

   if (targetOrder === neighborOrder) {
      // Normalize orders cleanly if duplicates ever exist
      const reordered = [...siblings];
      [reordered[position], reordered[neighborIndex]] = [reordered[neighborIndex], reordered[position]];
      await Watchlist.bulkWrite(
         reordered.map((item, idx) => ({
            updateOne: {
               filter: { _id: item._id, user: req.user._id },
               update: { $set: { sortOrder: idx } },
            },
         }))
      );
   } else {
      await Watchlist.bulkWrite([
         {
            updateOne: {
               filter: { _id: target._id, user: req.user._id },
               update: { $set: { sortOrder: neighborOrder } },
            },
         },
         {
            updateOne: {
               filter: { _id: neighbor._id, user: req.user._id },
               update: { $set: { sortOrder: targetOrder } },
            },
         },
      ]);
   }

   const stocks = await listUserWatchlist(req.user._id);
   res.json({ stocks });
});

// @desc    Update a watchlist item
// @route   PUT /api/watchlist/:id
// @access  Private
const updateWatchlistItem = asyncHandler(async (req, res) => {
   const { id } = req.params;
   if (!mongoose.isValidObjectId(id)) {
      res.status(400);
      throw new Error('잘못된 종목 ID입니다.');
   }

   const result = validateWatchlistInput(req.body);
   if (result.error) {
      res.status(400);
      throw new Error(result.error);
   }

   try {
      const updated = await Watchlist.findOneAndUpdate(
         { _id: id, user: req.user._id },
         { $set: result.value },
         { returnDocument: 'after', runValidators: true }
      );

      if (!updated) {
         res.status(404);
         throw new Error('종목을 찾을 수 없습니다.');
      }

      await syncUserClientCodes(req.user._id);
      refreshKisSubscriptions();
      refreshSingleStockSnapshot(updated.code);

      res.json({ stock: updated.toClientJSON() });
   } catch (error) {
      if (error.code === 11000) {
         res.status(409);
         throw new Error('이미 등록된 종목코드입니다.');
      }
      throw error;
   }
});

// @desc    Delete a watchlist item
// @route   DELETE /api/watchlist/:id
// @access  Private
const deleteWatchlistItem = asyncHandler(async (req, res) => {
   const { id } = req.params;
   if (!mongoose.isValidObjectId(id)) {
      res.status(400);
      throw new Error('잘못된 종목 ID입니다.');
   }

   const deleted = await Watchlist.findOneAndDelete({ _id: id, user: req.user._id });
   if (!deleted) {
      res.status(404);
      throw new Error('종목을 찾을 수 없습니다.');
   }

   await syncUserClientCodes(req.user._id);
   refreshKisSubscriptions();

   res.status(204).end();
});

export {
   getStatus,
   getWatchlist,
   createWatchlistItem,
   moveWatchlistItem,
   updateWatchlistItem,
   deleteWatchlistItem,
};
