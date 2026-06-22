/**
 * ============================================================
 * File: middlewares/notifyMiddleware.js
 * Layer: Express Middleware
 * Purpose:
 *   Inject notification data (flash message) from session
 *   into res.locals so that layout.ejs can render it globally.
 *
 * Works with:
 *   - services/notification/notifyBridge.js
 *   - services/notification/notifier.js
 *   - layout.ejs (uses res.locals.notification)
 *
 * Flow:
 *   notifyBridge → session._notify
 *   ↓
 *   injectNotification (this file)
 *   ↓
 *   res.locals.notification
 *   ↓
 *   layout.ejs render
 *
 * IMPORTANT:
 *   - Must be registered AFTER session middleware
 *   - Must be registered BEFORE routes
 *   - Should be global (app.use)
 * ============================================================
 */

export function injectNotification(req, res, next) {
  /**
   * If a notification exists in session,
   * move it into res.locals for one-time rendering.
   */
  if (req.session._notify) {
    res.locals.notification = req.session._notify;

    // Remove it so it behaves like a flash message
    delete req.session._notify;
  } else {
    // Ensure layout always has a defined variable
    res.locals.notification = null;
  }

  next();
}