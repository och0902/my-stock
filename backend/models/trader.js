import mongoose from 'mongoose';

const traderSchema = mongoose.Schema(
   {
      user: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User', },
      name: { type: String, required: true, trim: true, },
      description: { type: String, trim: true, default: '', },
   },
   {
      timestamps: true,
   }
);

traderSchema.pre('deleteOne', { document: true, query: false }, async function(next) {
   console.log(`Deleting all stocks for trader: ${this._id}`);
   await this.model('Stock').deleteMany({ trader: this._id });
   next();
});

const Trader = mongoose.model('Trader', traderSchema);

export default Trader;