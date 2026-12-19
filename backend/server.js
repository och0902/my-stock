import http from 'http';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';

import connectDB from './config/db.js';
import userRoutes from './routes/user.js';
import watchlistRoutes from './routes/watchlist.js';
import { getStatus } from './controllers/watchlist.js';
import { protect } from './middlewares/auth.js';
import { notFound, errorHandler } from './middlewares/error.js';
import { initializeKisStream } from './utils/kis-stream.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: false }));

app.get('/api/status', protect, getStatus);
app.use('/api/users', userRoutes);
app.use('/api/watchlist', watchlistRoutes);

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5341;

connectDB().then(() => {
   server.listen(PORT, () => {
      console.log(`my-stock.ystory52.com server running on port ${PORT}`);
      initializeKisStream(server);
   });
});
