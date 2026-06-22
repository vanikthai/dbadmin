/**
 * 📄 File: database/schema/APP3/user_face_embeddings.js
 * Program: APP3
 * Responsibility:
 * - Create user_face_embeddings table
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

export async function initUserFaceEmbeddingsSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const validDB = /^[a-zA-Z0-9_]+$/;

  if (!validDB.test(databaseName)) {
    throw new Error("Invalid database name");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    await connection.query(`USE \`${databaseName}\``);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS user_face_embeddings (

        embedding_id BIGINT AUTO_INCREMENT PRIMARY KEY,

        user_id INT NOT NULL UNIQUE,

        photo_id BIGINT NULL,

        embedding JSON NOT NULL,

        model_name VARCHAR(100)
          DEFAULT 'FaceNet',

        version VARCHAR(20)
          DEFAULT '1.0',

        program_code VARCHAR(100) NOT NULL,

        created_at BIGINT NOT NULL
          DEFAULT (UNIX_TIMESTAMP()),

        CONSTRAINT fk_embedding_user
          FOREIGN KEY (user_id)
          REFERENCES users(id)
          ON DELETE CASCADE,

        CONSTRAINT fk_embedding_photo
          FOREIGN KEY (photo_id)
          REFERENCES user_face_photos(photo_id)
          ON DELETE SET NULL

      );
    `);

    /**
     * 🆕 รองรับ table เก่าที่ยังไม่มี program_code
     */
    const [columns] = await connection.query(`
      SHOW COLUMNS FROM user_face_embeddings LIKE 'program_code';
    `);

    if (columns.length === 0) {
      await connection.query(`
        ALTER TABLE user_face_embeddings
        ADD COLUMN program_code VARCHAR(100) NULL;
      `);

      notify({
        type: "info",
        code: "APP3_SCHEMA_FACE_EMBEDDINGS_PROGRAM_CODE_ADDED",
        message: `program_code column added to user_face_embeddings in ${databaseName}`,
        target: "all",
      });
    }

    await connection
      .query(
        `
      CREATE UNIQUE INDEX uq_face_embedding_user
      ON user_face_embeddings(user_id);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_face_embedding_photo
      ON user_face_embeddings(photo_id);
    `,
      )
      .catch(() => {});

    /**
     * 🆕 program_code index
     */
    await connection
      .query(
        `
      CREATE INDEX idx_face_embedding_program_code
      ON user_face_embeddings(program_code);
    `,
      )
      .catch(() => {});

    notify({
      type: "success",
      code: "APP3_SCHEMA_FACE_EMBEDDINGS_READY",
      message: `user_face_embeddings ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "APP3_SCHEMA_FACE_EMBEDDINGS_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
