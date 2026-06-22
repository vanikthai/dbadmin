/**
 * /core/response.js
 * Helper สำหรับส่ง response มาตรฐาน + event สำหรับ client ดำเนินการต่อ
 */

/* =========================================================
   🔔 CREATE NOTIFY EVENT
========================================================= */
export function createNotifyEvent({
  type = "info",
  code = "SYSTEM_NOTIFY",
  message = "",
  target = "all",
  userId = null,
  role = null,
  data = null
} = {}) {

  // 🔥 auto fix: มี userId → เปลี่ยนเป็น user
  if (userId && target === "all") {
    target = "user";
  }

  // ✅ validation
  if (target === "user" && !userId) {
    throw new Error("createNotifyEvent: userId is required when target='user'");
  }

  if (target === "role" && !role) {
    throw new Error("createNotifyEvent: role is required when target='role'");
  }

  return {
    type: "notify",
    payload: {
      type,
      code,
      message,
      target,
      userId,
      role,
      data
    }
  };
}

/* =========================================================
   🛡 VALIDATE EVENTS (กลาง)
========================================================= */
function validateEvents(events = []) {

  return events.filter((event) => {

    if (event?.type !== "notify") return true;

    const payload = event.payload;

    if (payload?.target === "user" && !payload.userId) {
      console.warn("⚠️ Drop event: missing userId");
      return false;
    }

    if (payload?.target === "role" && !payload.role) {
      console.warn("⚠️ Drop event: missing role");
      return false;
    }

    return true;

  });

}

/* =========================================================
   📦 BASE RESPONSE
========================================================= */
export function sendResponse(res, {
  success = true,
  code = "SUCCESS",
  message = "Request successful",
  data = null,
  status = 200,
  events = []
} = {}) {

  const safeEvents = validateEvents(events);

  return res.status(status).json({
    success,
    code,
    message,
    data,
    time: Date.now(),
    events: safeEvents
  });

}

/* =========================================================
   ✅ SUCCESS
========================================================= */
export function sendSuccess(res, {
  code = "SUCCESS",
  message = "Request successful",
  data = null,
  events = []
} = {}) {

  return sendResponse(res, {
    success: true,
    code,
    message,
    data,
    status: 200,
    events
  });

}

/* =========================================================
   ❌ ERROR
========================================================= */
export function sendError(res, {
  code = "ERROR",
  message = "Request failed",
  data = null,
  status = 500,
  events = []
} = {}) {

  return sendResponse(res, {
    success: false,
    code,
    message,
    data,
    status,
    events
  });

}