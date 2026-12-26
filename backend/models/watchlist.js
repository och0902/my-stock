import mongoose from 'mongoose';

const watchlistSchema = mongoose.Schema(
   {
      user: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User', index: true },
      code: { type: String, required: true, trim: true, uppercase: true },
      name: { type: String, required: true, trim: true },
      type: { type: String, required: true, enum: ['ETF', '주식'], default: 'ETF' },
      group: { type: String, required: true, enum: ['KOSPI', 'KOSDAQ'], default: 'KOSPI' },
      sortOrder: { type: Number, required: true, default: 0 },
      purchasePrice: { type: Number, required: true, default: 0, min: 0 },
      quantity: { type: Number, required: true, default: 0, min: 0 },
   },
   {
      timestamps: true,
   }
);

watchlistSchema.index({ user: 1, code: 1 }, { unique: true });
watchlistSchema.index({ user: 1, group: 1, sortOrder: 1 });

watchlistSchema.methods.toClientJSON = function () {
   return {
      id: this._id.toString(),
      code: this.code,
      name: this.name,
      type: this.type,
      group: this.group,
      sortOrder: this.sortOrder,
      purchasePrice: this.purchasePrice,
      quantity: this.quantity,
   };
};

const Watchlist = mongoose.model('Watchlist', watchlistSchema, 'watchlists');

export default Watchlist;
