let ioInstance = null;

const EVENT_NAME = "system:notify";
const ALLOWED_TYPES = new Set(["info", "success", "warning", "error"]);

export function initNotifier(io) {
  ioInstance = io;
}

function normalizeType(type) {
  if (!type) return "info";
  return ALLOWED_TYPES.has(type) ? type : "info";
}

function normalizeTarget(target) {
  if (!target) return "all";
  if (["all", "user", "role"].includes(target)) return target;
  return "all";
}

export function notify({
  type = "info",
  code = "SYSTEM_NOTIFY",
  message,
  data = null,
  target = "all",
  userId = null,
  role = null,
}) {
  if (!ioInstance) {
    console.warn("⚠️ notifier: socket.io not initialized");
    return { success: false, reason: "SOCKET_NOT_INITIALIZED" };
  }

  if (typeof message !== "string" || !message.trim()) {
    console.warn("⚠️ notifier: message is required");
    return { success: false, reason: "MESSAGE_REQUIRED" };
  }

  target = normalizeTarget(target);

  const payload = {
    type: normalizeType(type),
    code: typeof code === "string" ? code : "SYSTEM_NOTIFY",
    message,
    data,
    time: Date.now(),
    meta: { target, userId, role },
  };

  try {
    if (target === "all") {
      ioInstance.emit(EVENT_NAME, payload);
    } 
    else if (target === "user" && (typeof userId === "string" || typeof userId === "number")) {
      ioInstance.to(`user:${String(userId)}`).emit(EVENT_NAME, payload);
    } 
    else if (target === "role" && typeof role === "string") {
      ioInstance.to(`role:${role}`).emit(EVENT_NAME, payload);
    } 
    else {
      console.warn("⚠️ notifier: invalid target, fallback to broadcast", { target, userId, role });
      ioInstance.emit(EVENT_NAME, payload);
    }

    return { success: true, payload };
  } catch (err) {
    console.error("Notifier emit error:", err);
    return { success: false, reason: "EMIT_FAILED" };
  }
}