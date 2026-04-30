import http from 'node:http';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import connectDatabase from './src/config/db.js';
import corsOptions from './src/config/corsOptions.js';
import {
  env,
  isProduction
} from './src/config/env.js';
import authRoutes from './src/routes/auth.routes.js';
import messageRoutes from './src/routes/message.routes.js';
import roomRoutes from './src/routes/room.routes.js';
import userRoutes from './src/routes/user.routes.js';
import errorMiddleware from './src/middleware/error.middleware.js';
import logger from './src/utils/logger.js';
import initializeSocketServer from './src/sockets/index.js';

const app = express();
const server = http.createServer(app);

initializeSocketServer(server, corsOptions);

app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(isProduction ? 'combined' : 'dev'));

app.get('/api/v1/health', (_request, response) => {
  response.status(200).json({
    success: true,
    message: 'Realtime chat API is running.'
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/messages', messageRoutes);
app.use('/api/v1/rooms', roomRoutes);

app.use(errorMiddleware);

const startServer = async () => {
  await connectDatabase();
  server.listen(env.port, () => {
    logger.info(`API server listening on port ${env.port}`);
  });
};

if (env.nodeEnv !== 'test') {
  startServer().catch((error) => {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  });
}

export { app, server };
export default app;
