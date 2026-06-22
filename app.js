// app.js

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import expressLayouts from "express-ejs-layouts";
import path from "path";
import { fileURLToPath } from "url";

import routes from "./routes/index.js";
import { bootstrap } from "./core/bootstrap.js";
import { injectNotification } from "./middlewares/notifyMiddleware.js";

import sessionConfig from "./config/session.js"; // ✅ ใช้ session config กลาง
import passportManager from "./config/passport.js"; // ✅ Passport manager

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

/* =========================
   🔥 INITIALIZER
========================= */

let systemInitialized = false;

async function initializeSystem() {
  if (systemInitialized) {
    return;
  }

  try {
    await bootstrap();
    systemInitialized = true;

    console.log("🚀 System initialized successfully");
  } catch (error) {
    console.error("❌ System initialization failed:", error.message);
    process.exit(1);
  }
}

await initializeSystem();

await initializeSystem();

/* =========================
   SECURITY
========================= */

app.use(
  helmet({
    hsts: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
  }),
);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* =========================
   VIEW ENGINE
========================= */

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use(expressLayouts);
app.set("layout", "layout");

/* =========================
   SESSION
========================= */

app.use(sessionConfig);

/* =========================
   PASSPORT
========================= */

app.use(passportManager.initialize());
app.use(passportManager.session());

app.locals.appName = "admin";
/* =========================
   USER INJECT
========================= */

app.use((req, res, next) => {
  res.locals.user = req.user || null;
  next();
});

/* =========================
   🔔 GLOBAL NOTIFICATION INJECTOR
========================= */

app.use(injectNotification);

/* =========================
   ROUTES
========================= */

app.use("/", routes);

/* =========================
   404 HANDLER
========================= */

app.use((req, res) => {
  if (req.originalUrl.startsWith("/api")) {
    return res.status(404).json({ error: "Not Found" });
  }

  res.status(404).render("404", {
    title: "404 - Not Found",
  });
});

export default app;
