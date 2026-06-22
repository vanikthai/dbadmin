// server.js

import https from "https";
import fs from "fs";
import app from "./app.js";
import { initSocket } from "./socket.js";

const PORT = 4100;

const sslOptions = {
  key: fs.readFileSync("/root/ssl/key.pem"),
  cert: fs.readFileSync("/root/ssl/cert.pem")
};

// สร้าง HTTPS server
const httpsServer = https.createServer(sslOptions, app);

// 🔥 เรียก socket initializer
initSocket(httpsServer);

// Start server
httpsServer.listen(PORT, () => {
  console.log(`🔒 JS5_DBADMIN running on https://localhost:${PORT}`);
});