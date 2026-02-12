const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const socketHandler = require('./sockets/socketHandler');
const appRoutes = require('./routes/index');
const connectDB = require('./config/db');
const cors = require('cors');

require('dotenv').config();

const app = express();
app.use(cors({
  origin: "*",
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
appRoutes(app);

// DB
connectDB();

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// Socket handler
socketHandler(io);

server.listen(process.env.PORT || 8080, () => {
  console.log('Server is running on port 8080');
});


// ---- Notes ----
    // socket.emit() → only the current connected user (the sender)
    // socket.to(room).emit() → everyone in that room EXCEPT the sender
    // socket.broadcast.emit() → everyone EXCEPT the sender (all connected users)
    // io.emit() → everyone connected (including sender)
    // io.to(room).emit() → everyone in that room (including sender)