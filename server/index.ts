import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer as createHttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { handleDemo } from "./routes/demo";

// Types for chat system
interface User {
  id: string;
  name: string;
  socketId: string;
}

interface Room {
  code: string;
  users: User[];
  createdAt: Date;
}

interface Message {
  id: string;
  roomCode: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: Date;
}

// In-memory storage for rooms and messages (temporary)
const rooms = new Map<string, Room>();
const messages = new Map<string, Message[]>();

// Generate unique 6-digit room code
function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Clean up empty rooms every 5 minutes
setInterval(() => {
  const now = new Date();
  for (const [code, room] of rooms.entries()) {
    if (room.users.length === 0 && (now.getTime() - room.createdAt.getTime()) > 300000) {
      rooms.delete(code);
      messages.delete(code);
      console.log(`Cleaned up empty room: ${code}`);
    }
  }
}, 300000);

export function createServer() {
  const app = express();
  const httpServer = createHttpServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Chat API routes
  app.post("/api/chat/create-room", (req, res) => {
    const { userName } = req.body;
    
    if (!userName || !userName.trim()) {
      return res.status(400).json({ error: "User name is required" });
    }

    let roomCode;
    do {
      roomCode = generateRoomCode();
    } while (rooms.has(roomCode));

    const room: Room = {
      code: roomCode,
      users: [],
      createdAt: new Date()
    };

    rooms.set(roomCode, room);
    messages.set(roomCode, []);

    res.json({ roomCode, message: "Room created successfully" });
  });

  app.get("/api/chat/room/:code", (req, res) => {
    const { code } = req.params;
    const room = rooms.get(code.toUpperCase());

    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }

    res.json({
      code: room.code,
      userCount: room.users.length,
      users: room.users.map(u => ({ id: u.id, name: u.name }))
    });
  });

  // Socket.IO connection handling
  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on("join-room", ({ roomCode, userName }) => {
      const code = roomCode.toUpperCase();
      const room = rooms.get(code);

      if (!room) {
        socket.emit("error", { message: "Room not found" });
        return;
      }

      // Check if user already exists in room
      const existingUser = room.users.find(u => u.name === userName);
      if (existingUser) {
        socket.emit("error", { message: "Username already taken in this room" });
        return;
      }

      const user: User = {
        id: socket.id,
        name: userName,
        socketId: socket.id
      };

      room.users.push(user);
      socket.join(code);

      // Send room history to new user
      const roomMessages = messages.get(code) || [];
      socket.emit("room-history", roomMessages);

      // Notify room about new user
      socket.to(code).emit("user-joined", {
        user: { id: user.id, name: user.name },
        userCount: room.users.length
      });

      socket.emit("joined-room", {
        roomCode: code,
        users: room.users.map(u => ({ id: u.id, name: u.name })),
        userCount: room.users.length
      });

      console.log(`User ${userName} joined room ${code}`);
    });

    socket.on("send-message", ({ roomCode, content }) => {
      const code = roomCode.toUpperCase();
      const room = rooms.get(code);

      if (!room) {
        socket.emit("error", { message: "Room not found" });
        return;
      }

      const user = room.users.find(u => u.socketId === socket.id);
      if (!user) {
        socket.emit("error", { message: "User not in room" });
        return;
      }

      const message: Message = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        roomCode: code,
        userId: user.id,
        userName: user.name,
        content: content.trim(),
        timestamp: new Date()
      };

      // Store message
      const roomMessages = messages.get(code) || [];
      roomMessages.push(message);
      messages.set(code, roomMessages);

      // Broadcast message to all users in room
      io.to(code).emit("new-message", message);

      console.log(`Message sent in room ${code} by ${user.name}: ${content}`);
    });

    socket.on("leave-room", ({ roomCode }) => {
      const code = roomCode.toUpperCase();
      const room = rooms.get(code);

      if (room) {
        const userIndex = room.users.findIndex(u => u.socketId === socket.id);
        if (userIndex !== -1) {
          const user = room.users[userIndex];
          room.users.splice(userIndex, 1);
          socket.leave(code);

          // Notify room about user leaving
          socket.to(code).emit("user-left", {
            user: { id: user.id, name: user.name },
            userCount: room.users.length
          });

          console.log(`User ${user.name} left room ${code}`);

          // Delete room if empty
          if (room.users.length === 0) {
            rooms.delete(code);
            messages.delete(code);
            console.log(`Room ${code} deleted - no users remaining`);
          }
        }
      }
    });

    // File transfer signaling
    socket.on("file-offer", (offer) => {
      const room = rooms.get(offer.roomCode!.toUpperCase());
      if (!room) {
        socket.emit("error", { message: "Room not found" });
        return;
      }

      if (offer.toUserId) {
        // Send to specific user
        socket.to(offer.toUserId).emit("file-offer", offer);
      } else {
        // Broadcast to all users in room except sender
        socket.to(offer.roomCode!.toUpperCase()).emit("file-offer", offer);
      }

      console.log(`File offer sent: ${offer.fileName} (${offer.fileSize} bytes) from ${offer.fromUserName}`);
    });

    socket.on("file-accept", ({ transferId, accepterId }) => {
      socket.broadcast.emit("file-accept", { transferId, accepterId });
    });

    socket.on("file-decline", ({ transferId, declinerId }) => {
      socket.broadcast.emit("file-decline", { transferId, declinerId });
    });

    socket.on("webrtc-offer", ({ transferId, offer, fromUserId }) => {
      socket.broadcast.emit("webrtc-offer", { transferId, offer, fromUserId });
    });

    socket.on("webrtc-answer", ({ transferId, answer, fromUserId }) => {
      socket.broadcast.emit("webrtc-answer", { transferId, answer, fromUserId });
    });

    socket.on("webrtc-ice-candidate", ({ transferId, candidate, fromUserId }) => {
      socket.broadcast.emit("webrtc-ice-candidate", { transferId, candidate, fromUserId });
    });

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.id}`);

      // Remove user from all rooms they might be in
      for (const [code, room] of rooms.entries()) {
        const userIndex = room.users.findIndex(u => u.socketId === socket.id);
        if (userIndex !== -1) {
          const user = room.users[userIndex];
          room.users.splice(userIndex, 1);

          // Notify room about user leaving
          socket.to(code).emit("user-left", {
            user: { id: user.id, name: user.name },
            userCount: room.users.length
          });

          console.log(`User ${user.name} disconnected from room ${code}`);

          // Delete room if empty
          if (room.users.length === 0) {
            rooms.delete(code);
            messages.delete(code);
            console.log(`Room ${code} deleted - no users remaining`);
          }
        }
      }
    });
  });

  // Attach io to the server for access in other parts of the app
  (httpServer as any).io = io;

  return httpServer;
}
