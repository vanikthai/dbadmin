// notifyBridge.js
import { notify } from "../core/notifier.js";
export function notifyAndRender(req, options) {
  // เก็บไว้ใน session (flash)
  req.session._notify = options;

  // ยิง socket ด้วย
  notify(options);
}