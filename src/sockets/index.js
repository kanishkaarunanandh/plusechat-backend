import { Server } from 'socket.io';
import User from '../models/User.js';
import { verifyAccessToken } from '../services/jwt.service.js';
import logger from '../utils/logger.js';
import { registerSocketServer } from '../services/socket.service.js';
import registerChatHandlers from './chat.handler.js';

/**
 * Creates the Socket.io server and wires authentication + events.
 * @param {import('node:http').Server} httpServer
 * @param {import('socket.io').ServerOptions} corsOptions
 * @returns {Server}
 */
const initializeSocketServer = (httpServer, corsOptions) => {
  const io = new Server(httpServer, {
    cors: corsOptions
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        throw new Error('Missing socket token.');
      }

      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub).select('name email avatar status');

      if (!user) {
        throw new Error('Socket user not found.');
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        status: user.status
      };

      next();
    } catch (error) {
      next(error);
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} (${socket.user.id})`);
    registerChatHandlers(io, socket);
  });

  registerSocketServer(io);
  return io;
};

export default initializeSocketServer;
