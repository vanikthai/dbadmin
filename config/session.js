/**
 * 📄 config/session.js (ESM)
 * -----------------------------
 * Session with FileStore + fallback MemoryStore
 * + System Notification
 */

import session from "express-session";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import createFileStore from "session-file-store";
import createMemoryStore from "memorystore";
import { notify } from "../core/notifier.js";

// ===== ESM __dirname =====
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===== Store factories =====
const FileStore = createFileStore(session);
const MemoryStore = createMemoryStore(session);

// ===== Session path =====
const sessionsPath = path.join(__dirname, "../sessions_dbadmin");

let store;

// ===== Try FileStore =====
try {
  fs.mkdirSync(sessionsPath, { recursive: true });
  fs.accessSync(sessionsPath, fs.constants.W_OK);

  store = new FileStore({
    path: sessionsPath,
    ttl: 60 * 60 * 24, // 1 วัน (วินาที)
    retries: 1,
  });

  console.log("✅ Session FileStore ready:", sessionsPath);

  // 🔔 system notify (ปลอดภัยต่อ socket ยังไม่พร้อม)
  try {
    notify({
      type: "success",
      code: "SESSION_FILESTORE_READY",
      message: "Session FileStore พร้อมใช้งาน",
      data: { path: sessionsPath },
      target: "user", // แจ้งเฉพาะผู้ใช้ (ไม่ต้องแจ้ง admin)
    });
  } catch {
    /* ignore notifier not ready */
  }
} catch (err) {
  console.warn("⚠️ Session FileStore failed, fallback to MemoryStore");
  console.warn(err.message);

  store = new MemoryStore({
    checkPeriod: 1000 * 60 * 60, // 1 ชม.
  });

  // 🔔 system notify (fallback)
  try {
    notify({
      type: "warning",
      code: "SESSION_FALLBACK_MEMORY",
      message: "Session FileStore ใช้งานไม่ได้ เปลี่ยนเป็น MemoryStore",
      data: { error: err.message },
      target: "user", // แจ้งเฉพาะผู้ใช้ (ไม่ต้องแจ้ง admin)
    });
  } catch {
    /* ignore notifier not ready */
  }
}

// ===== Session config =====
const sessionConfig = session({
  name: "js5admin.sid",
  store,
  secret: process.env.SESSION_SECRET || "112211",
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24, // 1 วัน
    secure: false, // HTTP / ไม่มี SSL → ต้อง false
    sameSite: "lax",
  },
});

export default sessionConfig;
