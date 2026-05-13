const calculateStockMetrics = (stock) => {
   const purchaseAmount = Number(stock.purchaseAmount) || 0;
   const quantity = Number(stock.quantity) || 0;
   const currentPrice = Number(stock.currentPrice) || 0;

   const currentValue = currentPrice * quantity;
   const profitLoss = currentValue - purchaseAmount;
   let returnRate = 0;
   if (purchaseAmount !== 0) {
       returnRate = (profitLoss / purchaseAmount) * 100;
   }

   return {
      currentValue: parseFloat(currentValue.toFixed(2)),
      profitLoss: parseFloat(profitLoss.toFixed(2)),
      returnRate: parseFloat(returnRate.toFixed(2)),
   };
};

const calculatePortfolioSummary = (stocks) => {
   let totalPurchaseAmount = 0;
   let totalCurrentValue = 0;

   stocks.forEach(stock => {
      totalPurchaseAmount += (stock.purchaseAmount || 0);
      totalCurrentValue += (stock.currentValue || 0);
   });

   const totalProfitLoss = totalCurrentValue - totalPurchaseAmount;
   let overallReturnRate = 0;
   if (totalPurchaseAmount !== 0) {
      overallReturnRate = (totalProfitLoss / totalPurchaseAmount) * 100;
   }

   return {
      totalPurchaseAmount: parseFloat(totalPurchaseAmount.toFixed(2)),
      totalCurrentValue: parseFloat(totalCurrentValue.toFixed(2)),
      totalProfitLoss: parseFloat(totalProfitLoss.toFixed(2)),
      overallReturnRate: parseFloat(overallReturnRate.toFixed(2)),
   };
};

export {
   calculateStockMetrics, calculatePortfolioSummary
}