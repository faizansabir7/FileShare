import express from "express";
import cors from "cors";
import serverless from "serverless-http";
import { handleDemo } from "../../server/routes/demo";

// Note: Socket.IO requires persistent connections which aren't available in Netlify Functions
// For production deployment, we'll need to use a different real-time solution or deploy elsewhere

// Types for chat system (simplified for serverless)
interface Room {
  code: string;
  users: string[];
  createdAt: number;
}

interface Message {
  id: string;
  roomCode: string;
  userName: string;
  content: string;
  timestamp: number;
}

// In-memory storage (Note: This will reset between function calls in serverless)
// For production, you'd want to use a database like Supabase, PlanetScale, etc.
let rooms = new Map<string, Room>();
let messages = new Map<string, Message[]>();

// Generate unique 6-digit room code
function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

const app = express();

// Middleware
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", message: "LocalShare API is running" });
});

// Example API routes
app.get("/api/ping", (_req, res) => {
  const ping = process.env.PING_MESSAGE ?? "ping";
  res.json({ message: ping });
});

app.get("/api/demo", handleDemo);

// Chat API routes (HTTP-based for serverless compatibility)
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
    users: [userName.trim()],
    createdAt: Date.now()
  };

  rooms.set(roomCode, room);
  messages.set(roomCode, []);

  res.json({ 
    roomCode, 
    message: "Room created successfully",
    userCount: 1 
  });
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
    users: room.users.map((name, index) => ({ id: `user_${index}`, name }))
  });
});

app.post("/api/chat/join-room", (req, res) => {
  const { roomCode, userName } = req.body;
  const code = roomCode.toUpperCase();
  const room = rooms.get(code);

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  if (room.users.includes(userName)) {
    return res.status(400).json({ error: "Username already taken in this room" });
  }

  room.users.push(userName);
  
  res.json({
    roomCode: code,
    users: room.users.map((name, index) => ({ id: `user_${index}`, name })),
    userCount: room.users.length,
    message: "Successfully joined room"
  });
});

app.post("/api/chat/send-message", (req, res) => {
  const { roomCode, userName, content } = req.body;
  const code = roomCode.toUpperCase();
  const room = rooms.get(code);

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  if (!room.users.includes(userName)) {
    return res.status(403).json({ error: "User not in room" });
  }

  const message: Message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    roomCode: code,
    userName,
    content: content.trim(),
    timestamp: Date.now()
  };

  const roomMessages = messages.get(code) || [];
  roomMessages.push(message);
  messages.set(code, roomMessages);

  res.json({ message: "Message sent", messageId: message.id });
});

app.get("/api/chat/messages/:code", (req, res) => {
  const { code } = req.params;
  const roomMessages = messages.get(code.toUpperCase()) || [];
  
  res.json({ messages: roomMessages });
});

app.post("/api/chat/leave-room", (req, res) => {
  const { roomCode, userName } = req.body;
  const code = roomCode.toUpperCase();
  const room = rooms.get(code);

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  room.users = room.users.filter(user => user !== userName);
  
  if (room.users.length === 0) {
    rooms.delete(code);
    messages.delete(code);
  }

  res.json({ message: "Left room successfully" });
});

// File transfer endpoints (simplified for serverless)
app.post("/api/files/offer", (req, res) => {
  // In a real implementation, you'd store file transfer offers in a database
  res.json({ message: "File offer received" });
});

// Catch all handler
app.use("*", (req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Export serverless handler
export const handler = serverless(app);
