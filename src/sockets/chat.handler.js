import User from '../models/User.js';
import logger from '../utils/logger.js';

const onlineUsers = new Map();

/**
 * Registers all realtime chat event listeners for a connected socket.
 * @param {import('socket.io').Server} io
 * @param {import('socket.io').Socket} socket
 */
const registerChatHandlers = (io, socket) => {
  const userId = socket.user.id;

  socket.join(`user:${userId}`);
  onlineUsers.set(userId, socket.id);
  socket.broadcast.emit('user_online', { userId });
  User.findByIdAndUpdate(userId, { status: 'online' }).catch(() => {});

  socket.on('join_room', async ({ roomId }) => {
    socket.join(roomId);
    socket.to(roomId).emit('user_online', { userId, roomId });
  });

  socket.on('leave_room', ({ roomId }) => {
    socket.leave(roomId);
  });

  socket.on('send_message', async (payload) => {
    const {
      roomId
    } = payload;

    if (!roomId) {
      return;
    }

    io.to(roomId).emit('receive_message', {
      ...payload
    });
  });

  socket.on('typing_start', ({ roomId }) => {
    socket.to(roomId).emit('typing_start', {
      roomId,
      userId,
      userName: socket.user.name
    });
  });

  socket.on('typing_stop', ({ roomId }) => {
    socket.to(roomId).emit('typing_stop', {
      roomId,
      userId
    });
  });

  socket.on('disconnect', async () => {
    onlineUsers.delete(userId);
    socket.broadcast.emit('user_offline', { userId });

    await User.findByIdAndUpdate(userId, { status: 'offline' }).catch(() => {});
    logger.info(`Socket disconnected: ${socket.id} (${userId})`);
  });
};

export default registerChatHandlers;
