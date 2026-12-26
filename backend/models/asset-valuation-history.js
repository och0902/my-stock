import mongoose from 'mongoose';

const portfolioHistorySchema = mongoose.Schema(
   {
      user: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User', index: true },
      date: { type: String, required: true },
      investedTotal: { type: Number, required: true },
      marketTotal: { type: Number, required: true },
      profitTotal: { type: Number, required: true },
      dayProfitTotal: { type: Number, default: null },
   },
   { timestamps: true }
);

portfolioHistorySchema.index({ user: 1, date: 1 }, { unique: true });

const AssetValuationHistory = mongoose.model('AssetValuationHistory', portfolioHistorySchema, 'assetvaluationhistories');

export default AssetValuationHistory;
