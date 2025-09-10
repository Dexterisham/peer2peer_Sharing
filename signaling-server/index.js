
const express = require('express');
const http = require('http');
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow all origins for simplicity. For production, you'd restrict this.
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Host creates a new table
  socket.on('host-table', (tableId) => {
    // Check if the room already exists and has someone in it
    const room = io.sockets.adapter.rooms.get(tableId);
    if (room && room.size > 0) {
      socket.emit('error-message', 'This table is already in use.');
      return;
    }
    socket.join(tableId);
    console.log(`User ${socket.id} created and joined table: ${tableId}`);
    socket.emit('table-created', tableId);
  });

  // Guest joins an existing table
  socket.on('join-table', (tableId) => {
    const room = io.sockets.adapter.rooms.get(tableId);
    if (!room || room.size === 0) {
      socket.emit('error-message', 'Table not found.');
      return;
    }
    if (room.size >= 2) {
      socket.emit('error-message', 'This table is full.');
      return;
    }
    socket.join(tableId);
    console.log(`User ${socket.id} joined table: ${tableId}`);
    
    // Notify the host (the first client in the room) that a guest has joined
    const hostSocketId = [...room].find(id => id !== socket.id);
    if(hostSocketId) {
        io.to(hostSocketId).emit('guest-joined', socket.id);
    }
    socket.emit('join-successful');
  });

  // Relay signaling messages
  socket.on('signal', (data) => {
    // Find the room the user is in (they should only be in one)
    const currentRooms = [...socket.rooms];
    const tableId = currentRooms.find(room => room !== socket.id);

    if (tableId) {
      // Send the signal to the other user in the room
      socket.to(tableId).emit('signal', data);
      console.log(`Relaying signal from ${socket.id} in table ${tableId}`);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    // Find any room the user was in and notify the other user
    const currentRooms = [...socket.rooms];
    const tableId = currentRooms.find(room => room !== socket.id);
    if (tableId) {
      socket.to(tableId).emit('peer-disconnected');
    }
  });
});

server.listen(PORT, () => {
  console.log(`Signaling server listening on port ${PORT}`);
});

