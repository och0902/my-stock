import mongoose from 'mongoose';

const stockSchema = mongoose.Schema(
   {
      user: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User', },
      trader: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Trader', },
      name: { type: String, required: true, },
      code: { type: String, required: true, },
      marketType: { type: String, required: true, enum: ['KOSPI', 'KOSDAQ'], default: 'KOSPI', },
      quantity: { type: Number, required: true, min: 1, },
      purchaseAmount: { type: Number, required: true, min: 1, },
      averagePrice: { type: Number, required: true, min: 1, },
      currentPrice: { type: Number, default: 0, },
      currentValue: { type: Number, default: 0, },
      profitLoss: { type: Number, default: 0, },
      returnRate: { type: Number, default: 0, },
   },
   {
      timestamps: true,
   }
);

const Stock = mongoose.model('Stock', stockSchema);

export default Stock;