import asyncHandler from 'express-async-handler';
import AssetValuationHistory from '../models/asset-valuation-history.js';

export const getAssetValuationHistory = asyncHandler(async (req, res) => {
   const history = await AssetValuationHistory.find({ user: req.user._id })
      .sort({ date: -1 })
      .limit(365)
      .select('date investedTotal marketTotal profitTotal dayProfitTotal -_id')
      .lean();

   res.json({ history: history.reverse() });
});
