const { addUser, removeUser, getSocketId } = require("../utils/onlineUsers");
const Message = require("../models/Message");

module.exports = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("Unauthorized"));

    try {
      const decoded = require("jsonwebtoken").verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket) => {
    console.log(`User connected: ${socket.user.id}`);
    addUser(socket.user.id, socket.id);

    // Send pending offline messages
    const pendingMessages = await Message.find({
      recipient: socket.user.id,
      delivered: false
    });

    pendingMessages.forEach(msg => {
      socket.emit("privateMessage", msg);
    });

    // Mark delivered
    await Message.updateMany(
      { recipient: socket.user.id, delivered: false },
      { delivered: true }
    );

    // Private Message
    socket.on("privateMessage", async ({ recipientId, content, type }) => {
      const message = await Message.create({
        sender: socket.user.id,
        recipient: recipientId,
        content,
        type
      });

      const recipientSocketId = getSocketId(recipientId);

      if (recipientSocketId) {
        io.to(recipientSocketId).emit("privateMessage", message);
        message.delivered = true;
        await message.save();
      }

      // Emit to sender for UI update
      socket.emit("privateMessage", message);
    });

    // Join Group Room
    socket.on("joinRoom", (room) => {
      socket.join(room);
      console.log(`${socket.user.id} joined ${room}`);
    });

    // Send message to group
    socket.on("groupMessage", async ({ room, content, type }) => {
      const message = await Message.create({
        sender: socket.user.id,
        room,
        content,
        type,
        delivered: true
      });

      io.to(room).emit("groupMessage", message);
    });

    // Handle disconnect
    socket.on("disconnect", () => {
      removeUser(socket.user.id);
      console.log(`User disconnected: ${socket.user.id}`);
    });
  });
};
