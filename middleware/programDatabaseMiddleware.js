import mysql from "mysql2/promise";
import { getDB } from "../config/database.js";

const connectionCache = new Map();

export async function programDatabaseMiddleware(req, res, next) {

  const programCode = req.headers["x-program-id"];
  const apiToken = req.headers["x-program-key"];

  if (!programCode || !apiToken) {
    return res.status(401).json({
      success: false,
      message: "Program credentials missing",
    });
  }

  try {

    const coreDB = getDB();

    const [rows] = await coreDB.query(
      `
      SELECT *
      FROM admin.program_registry
      WHERE program_code = ?
      AND api_token = ?
      AND is_active = TRUE
      LIMIT 1
      `,
      [programCode, apiToken]
    );

    if (!rows.length) {
      return res.status(403).json({
        success: false,
        message: "Invalid program credentials",
      });
    }

    const program = rows[0];
    const key = `${program.db_host}_${program.db_name}`;

    let db = connectionCache.get(key);

    // 🔧 create pool if not exists
    if (!db) {

      db = mysql.createPool({
        host: program.db_host,
        port: program.db_port || 3306,
        user: program.db_user,
        password: program.db_password,
        database: program.db_name,
        connectionLimit: 10,
        waitForConnections: true,
        queueLimit: 0,
        connectTimeout: 10000
      });

      connectionCache.set(key, db);
    }

    // 🔎 health check (กัน pool ตาย)
    try {
      await db.query("SELECT 1");
    } catch (err) {

      console.log("⚠️ DB pool unhealthy, recreating...");

      connectionCache.delete(key);

      db = mysql.createPool({
        host: program.db_host,
        port: program.db_port || 3306,
        user: program.db_user,
        password: program.db_password,
        database: program.db_name,
        connectionLimit: 10,
        waitForConnections: true,
        queueLimit: 0,
        connectTimeout: 10000
      });

      connectionCache.set(key, db);
    }

    req.program = program;
    req.db = db;

    next();

  } catch (err) {

    console.error("programDatabaseMiddleware error:", err);

    return res.status(500).json({
      success: false,
      message: err.message,
    });

  }

}