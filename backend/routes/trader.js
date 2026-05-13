import express from 'express';
import {
   getTraders, createTrader, getTraderById, updateTrader, deleteTrader,
} from '../controllers/trader.js';
import {
   getStocksByTrader, createStock, getStockById, updateStock, deleteStock,
   refreshStocksDataByTrader,
} from '../controllers/stock.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router({ mergeParams: true });

router.route('/')
   .get(protect, getTraders)
   .post(protect, createTrader);

router.route('/:id')
   .get(protect, getTraderById)
   .put(protect, updateTrader)
   .delete(protect, deleteTrader);

router.route('/:traderId/stocks')
.get(protect, getStocksByTrader)
.post(protect, createStock);

router.route('/:traderId/stocks/:id')
   .get(protect, getStockById)
   .put(protect, updateStock)
   .delete(protect, deleteStock);

router.route('/:traderId/stocks/refresh')
   .post(protect, refreshStocksDataByTrader);

export default router;