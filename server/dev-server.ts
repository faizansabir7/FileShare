import { createServer } from "./index";

const port = 3001;
const httpServer = createServer();

httpServer.listen(port, () => {
  console.log(`🚀 LocalShare API server running on port ${port}`);
  console.log(`🔌 Socket.IO server ready for connections`);
  console.log(`📡 WebRTC signaling server active`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("🛑 Received SIGTERM, shutting down gracefully");
  httpServer.close(() => {
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("🛑 Received SIGINT, shutting down gracefully");
  httpServer.close(() => {
    process.exit(0);
  });
});
