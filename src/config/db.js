import mongoose from 'mongoose';
import env from './env.js';
import logger from '../utils/logger.js';

/**
 * Establishes the MongoDB connection used by the API.
 * @returns {Promise<typeof mongoose>}
 */
const connectDatabase = async () => {
  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(env.mongoUri, {
    autoIndex: true
  });

  logger.info(`MongoDB connected: ${connection.connection.host}`);
  return connection;
};

export default connectDatabase;
