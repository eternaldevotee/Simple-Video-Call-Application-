const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Store room information
const rooms = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join a room
  socket.on('join-room', (roomId, userId) => {
    console.log(`User ${userId} joining room ${roomId}`);
    
    socket.join(roomId);
    socket.userId = userId;
    socket.roomId = roomId;

    // Initialize room if it doesn't exist
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }
    
    const room = rooms.get(roomId);
    room.add(userId);

    // Notify other users in the room
    socket.to(roomId).emit('user-connected', userId);

    // Send existing users to the new user
    const existingUsers = Array.from(room).filter(id => id !== userId);
    if (existingUsers.length > 0) {
      socket.emit('existing-users', existingUsers);
    }

    console.log(`Room ${roomId} now has ${room.size} users`);
  });

  // Handle WebRTC signaling
  socket.on('offer', (offer, roomId, targetUserId) => {
    socket.to(roomId).emit('offer', offer, socket.userId);
  });

  socket.on('answer', (answer, roomId, targetUserId) => {
    socket.to(roomId).emit('answer', answer, socket.userId);
  });

  socket.on('ice-candidate', (candidate, roomId) => {
    socket.to(roomId).emit('ice-candidate', candidate, socket.userId);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    if (socket.roomId && socket.userId) {
      const room = rooms.get(socket.roomId);
      if (room) {
        room.delete(socket.userId);
        if (room.size === 0) {
          rooms.delete(socket.roomId);
        } else {
          socket.to(socket.roomId).emit('user-disconnected', socket.userId);
        }
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} to access the video call app`);
});