const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { JWT_ACCESS_SECRET, FRONTEND_URL } = require('../config/env');

let io = null;

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: [FRONTEND_URL, 'http://localhost:5173'],
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true
    }
  });

  // Authentication Handshake Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication error: Token required'));
    }

    try {
      const decoded = jwt.verify(token, JWT_ACCESS_SECRET);
      socket.user = decoded; // Attach user payload to socket
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid token'));
    }
  });

  // Handle Connections
  io.on('connection', (socket) => {
    const { id: userId, role } = socket.user;
    console.log(`Socket Connected: User ${userId} (${role}) via socket ID ${socket.id}`);

    // Join user-specific room
    socket.join(`user_${userId}`);

    // Join role-specific room
    socket.join(`role_${role}`);

    socket.on('disconnect', () => {
      console.log(`Socket Disconnected: ${socket.id} for User ${userId}`);
    });
  });

  return io;
};

// Global emission helpers
const getIO = () => {
  if (!io) {
    throw new Error('Socket.io has not been initialized yet!');
  }
  return io;
};

const emitToUser = (userId, event, data) => {
  try {
    const ioInstance = getIO();
    ioInstance.to(`user_${userId}`).emit(event, data);
    console.log(`[Socket Emit] Event "${event}" sent to user_${userId}`);
  } catch (error) {
    console.error(`[Socket Error] Failed to emit to user ${userId}:`, error.message);
  }
};

const emitToRole = (role, event, data) => {
  try {
    const ioInstance = getIO();
    ioInstance.to(`role_${role}`).emit(event, data);
    console.log(`[Socket Emit] Event "${event}" sent to role_${role}`);
  } catch (error) {
    console.error(`[Socket Error] Failed to emit to role ${role}:`, error.message);
  }
};

module.exports = {
  initializeSocket,
  getIO,
  emitToUser,
  emitToRole
};
