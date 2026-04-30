let socketServer;

/**
 * Registers the shared Socket.io server instance.
 * @param {import('socket.io').Server} io
 */
export const registerSocketServer = (io) => {
  socketServer = io;
};

/**
 * Emits an event to every client joined to a room.
 * @param {string} roomId
 * @param {string} eventName
 * @param {object} payload
 */
export const emitToRoom = (roomId, eventName, payload) => {
  socketServer?.to(roomId).emit(eventName, payload);
};

/**
 * Emits an event to a specific user room.
 * @param {string} userId
 * @param {string} eventName
 * @param {object} payload
 */
export const emitToUser = (userId, eventName, payload) => {
  socketServer?.to(`user:${userId}`).emit(eventName, payload);
};

export default {
  registerSocketServer,
  emitToRoom,
  emitToUser
};
