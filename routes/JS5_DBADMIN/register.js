import { Router } from "express";

import users from "../../models/JS5_DBADMIN/users.js";
import { notify } from "../../core/notifier.js";

const router = Router();

/* Register Page */
router.get("/", (req, res) => {
  res.render("register", { title: "Register" });
});

/* Register User */
router.post("/", async (req, res) => {
  const { username, password } = req.body;

  const dbName = process.env.PROGRAM_DB_NAME;

  try {
    const user = await users.addUser(dbName, username, password);

    notify({
      type: "success",
      code: "USER_REGISTERED",
      message: `User ${username} registered`,
      target: "all",
    });

    res.redirect("/admin/login");
  } catch (err) {
    res.status(400).json({
      ok: false,
      message: err.message,
    });
  }
});

export default router;
