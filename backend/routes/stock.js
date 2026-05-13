import express from 'express';
import {
   getAllStocksForUser, refreshAllStocksData,
} from '../controllers/stock.js';
import { protect } from '../middlewares/auth.js';

const router = express.Router({ mergeParams: true });

router.route('/all') 
   .get(protect, getAllStocksForUser); 

router.route('/refresh-all')
   .post(protect, refreshAllStocksData);

export default router;