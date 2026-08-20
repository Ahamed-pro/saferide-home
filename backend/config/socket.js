const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');


function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || '*', methods: ['GET', 'POST'] },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('No auth token provided.'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token.'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    
    if (socket.userRole === 'driver') socket.join('drivers');

    console.log(`🔌 socket connected: user #${socket.userId} (${socket.userRole})`);

    
    const relay = (event) => (payload) => {
      if (!payload?.toUserId) return;
      io.to(`user:${payload.toUserId}`).emit(event, { ...payload, fromUserId: socket.userId });
    };
    socket.on('call:offer', relay('call:offer'));
    socket.on('call:answer', relay('call:answer'));
    socket.on('call:ice', relay('call:ice'));
    socket.on('call:end', relay('call:end'));
    socket.on('call:reject', relay('call:reject'));

    socket.on('disconnect', () => {
      console.log(`🔌 socket disconnected: user #${socket.userId}`);
    });
  });

  return io;
}

module.exports = { initSocket };