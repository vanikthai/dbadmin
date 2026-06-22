/**
 * 📄 File: database/schema/APP3/user_face_photos.js
 * Program: APP3
 * Responsibility:
 * - Create user_face_photos table
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

export async function initUserFacePhotosSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    await connection.query(`USE \`${databaseName}\``);

    await connection.query(`
  CREATE TABLE IF NOT EXISTS user_face_photos (
    photo_id BIGINT AUTO_INCREMENT PRIMARY KEY,

    user_id INT NOT NULL UNIQUE,

    filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,

    status ENUM('active','inactive')
      DEFAULT 'active',

    created_at BIGINT NOT NULL
      DEFAULT (UNIX_TIMESTAMP()),

    CONSTRAINT fk_face_photos_user
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE
  );
`);

    await connection
      .query(
        `
      CREATE INDEX idx_face_photos_user_id
      ON user_face_photos(user_id);
    `,
      )
      .catch(() => {});

    notify({
      type: "success",
      code: "APP3_SCHEMA_FACE_PHOTOS_READY",
      message: `user_face_photos ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP3_SCHEMA_FACE_PHOTOS_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
