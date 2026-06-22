import { Router } from "express";
import passport from "passport";

import { notify } from "../../core/notifier.js";

const router = Router();

/**
 * Login Page
 */
router.get("/", (req, res) => {
  res.render("login", { title: "Login" });
});

/**
 * Login Action
 */
router.post("/", (req, res, next) => {

  passport.authenticate("local", (err, user, info) => {

    if (err) return next(err);

    if (!user) {
      return res.status(401).json({
        ok: false,
        message: info?.message || "Invalid username or password"
      });
    }

    req.login(user, (err) => {

      if (err) return next(err);

      try {
        notify({
          type: "success",
          code: "LOGIN_SUCCESS",
          message: `User ${user.username} logged in`,
          target: "all"
        });
      } catch (e) {
        console.warn("Notifier error:", e.message);
      }

      return res.redirect("/");

    });

  })(req, res, next);

});

export default router;