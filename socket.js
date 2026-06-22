// socket.js

import { Server } from "socket.io";
import { initNotifier } from "./core/notifier.js";

let ioInstance = null;

export function initSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: true,
      credentials: true
    }
  });

  // ส่ง io เข้า notifier
  initNotifier(io);

  io.on("connection", (socket) => {
    console.log("🔌 Client connected:", socket.id);

    // TODO: ภายหลังดึง role จาก session จริง
    socket.join("role:admin");

    socket.on("disconnect", () => {
      console.log("❌ Client disconnected:", socket.id);
    });
  });

  ioInstance = io;
  return io;
}

export function getIO() {
  if (!ioInstance) {
    throw new Error("Socket.io not initialized");
  }
  return ioInstance;
}