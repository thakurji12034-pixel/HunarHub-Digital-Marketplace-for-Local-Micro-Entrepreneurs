import mongoose from 'mongoose';

/**
 * Connect to MongoDB using MONGODB_URI.
 * Uses explicit timeouts suitable for Atlas M0 and Render cold starts.
 */
export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });
  return mongoose.connection;
}
