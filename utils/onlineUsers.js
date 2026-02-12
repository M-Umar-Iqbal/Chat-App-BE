const onlineUsers = new Map();

const addUser = (userId, socketId) => {
  onlineUsers.set(userId, socketId);
};

const removeUser = (userId) => {
  onlineUsers.delete(userId);
};

const getSocketId = (userId) => onlineUsers.get(userId);

module.exports = { onlineUsers, addUser, removeUser, getSocketId };