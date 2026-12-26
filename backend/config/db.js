import mongoose from 'mongoose';

const connectDB = async () => {
   mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected; Mongoose will attempt to reconnect.');
   });

   let attempt = 0;
   while (mongoose.connection.readyState !== 1) {
      try {
         const conn = await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000,
            connectTimeoutMS: 10000,
         });
         console.log(`MongoDB Connected: ${conn.connection.host}:${conn.connection.port}`);
         return;
      } catch (error) {
         attempt += 1;
         const delay = Math.min(attempt * 5000, 30000);
         console.error(`MongoDB connection failed (attempt ${attempt}): ${error.message}. Retrying in ${delay / 1000}s.`);
         await new Promise((resolve) => setTimeout(resolve, delay));
      }
   }
};

export default connectDB;
