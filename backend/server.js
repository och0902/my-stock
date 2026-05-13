import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';

import connectDB from './config/db.js';
import userRoutes from './routes/user.js';
import traderRoutes from './routes/trader.js';
import stockRoutes from './routes/stock.js';

import { notFound, errorHandler } from './middlewares/error.js';

const app = express();
app.use(cors());

dotenv.config();
connectDB();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use('/api/users', userRoutes);
app.use('/api/traders', traderRoutes);
app.use('/api/stocks', stockRoutes);

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
   console.log(`Server running on port ${PORT}`);
});