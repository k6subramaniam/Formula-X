const http = require('node:http');
const { Server } = require('socket.io');
const { RoomManager, TICK_RATE } = require('./game');

const port = Number(process.env.PORT || 3000);
const roomManager = new RoomManager();

const httpServer = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

const io = new Server(httpServer, {
  cors: {
    origin: '*'
  }
});

io.on('connection', (socket) => {
  const room = roomManager.allocateRoomForPlayer(socket.id);
  socket.join(room.id);

  io.to(room.id).emit('room:state', roomManager.snapshotRoom(room));

  socket.on('car:input', (input) => {
    const inputRoom = roomManager.setInput(socket.id, input);
    if (!inputRoom) {
      socket.emit('room:error', { message: 'Player has no active room.' });
    }
  });

  socket.on('disconnect', () => {
    const updatedRoom = roomManager.removePlayer(socket.id);
    if (updatedRoom) {
      io.to(updatedRoom.id).emit('room:state', roomManager.snapshotRoom(updatedRoom));
    }
  });
});

const tickMs = Math.round(1000 / TICK_RATE);
setInterval(() => {
  roomManager.step(1 / TICK_RATE);

  for (const room of roomManager.rooms.values()) {
    io.to(room.id).emit('room:tick', roomManager.snapshotRoom(room));
  }
}, tickMs);

httpServer.listen(port, () => {
  console.log(`Formula-X socket server listening on :${port}`);
});
