// middlewares/requireAdmin.js

export default function requireAdmin(req, res, next) {

  /**
   * ==========================================================
   * DEV AUTH BYPASS (Controlled by ENV)
   * ==========================================================
   */
  if (process.env.DEV_BYPASS_AUTH === "true") {

    const devUser = {
      id: 1,
      username: "dev_admin",
      role: "admin"
    };

    req.user = devUser;

    if (req.session) {
      req.session.user = devUser;
    }

    return next();
  }

  /**
   * ==========================================================
   * PRODUCTION AUTH CHECK
   * ==========================================================
   */

  const user = req.user || (req.session && req.session.user);

  if (!user) {
    return res.redirect("/login");
  }

  if (user.role !== "admin") {
    return res.status(403).send("Forbidden");
  }

  next();
}