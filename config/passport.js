import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import users from "../models/JS5_DBADMIN/users.js";
import { notify } from "../core/notifier.js";

const DB = process.env.PROGRAM_DB_NAME || "maindb";

class PassportManager {

  constructor() {
    this.setupStrategy();
  }

  setupStrategy() {

    passport.use(
      new LocalStrategy(
        {
          usernameField: "username",
          passwordField: "password"
        },
        async (username, password, done) => {

          try {

            const user = await users.validatePassword(
              DB,
              username,
              password
            );

            if (!user) {

              notify({
                type: "warning",
                code: "AUTH_LOGIN_FAILED",
                message: `Login failed: ${username}`,
                data: { username },
                target: "all"
              });

              return done(null, false, {
                message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"
              });

            }

            if (user.role === "stop_service") {

              notify({
                type: "error",
                code: "AUTH_LOGIN_BLOCKED",
                message: `Blocked login: ${user.username}`,
                data: { userId: user.id },
                target: "user",
                userId: user.id
              });

              return done(null, false, {
                message: "บัญชีนี้ถูกระงับการใช้งาน"
              });

            }

            notify({
              type: "success",
              code: "AUTH_LOGIN_SUCCESS",
              message: `User login: ${user.username}`,
              data: { userId: user.id },
              target: "user",
              userId: user.id
            });

            return done(null, user);

          } catch (err) {

            console.error("AUTH ERROR:", err);
            return done(err);

          }

        }
      )
    );

    passport.serializeUser((user, done) => {
      done(null, user.id);
    });

    passport.deserializeUser(async (id, done) => {

      try {

        const user = await users.findById(DB, id);

        if (!user) return done(null, false);

        done(null, user);

      } catch (err) {

        done(err);

      }

    });

  }

  initialize() {
    return passport.initialize();
  }

  session() {
    return passport.session();
  }

}

const passportManager = new PassportManager();

export default passportManager;