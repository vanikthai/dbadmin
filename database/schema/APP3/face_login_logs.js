/**
 * 📄 File: database/schema/APP3/face_login_logs.js
 * Program: APP3
 * Responsibility:
 * - Create face_login_logs table
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

export async function initFaceLoginLogsSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    await connection.query(`USE \`${databaseName}\``);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS face_login_logs (

        log_id BIGINT AUTO_INCREMENT PRIMARY KEY,

        user_id INT NOT NULL,

        similarity_score DECIMAL(8,6) NULL,

        login_status ENUM(
          'success',
          'failed'
        ) NOT NULL,

        ip_address VARCHAR(45) NULL,

        user_agent TEXT NULL,

        created_at BIGINT NOT NULL
          DEFAULT (UNIX_TIMESTAMP()),

        CONSTRAINT fk_face_login_user
          FOREIGN KEY (user_id)
          REFERENCES users(id)
          ON DELETE CASCADE

      );
    `);

    await connection
      .query(
        `
        CREATE INDEX idx_face_login_user
        ON face_login_logs(user_id);
      `,
      )
      .catch(() => {});

    await connection
      .query(
        `
        CREATE INDEX idx_face_login_created
        ON face_login_logs(created_at);
      `,
      )
      .catch(() => {});

    notify({
      type: "success",
      code: "APP3_SCHEMA_FACE_LOGIN_LOGS_READY",
      message: `face_login_logs ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP3_SCHEMA_FACE_LOGIN_LOGS_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
