/**
 * 📄 File: models/APP3/user_face_embeddings.js
 * Program: APP3
 * Database: MySQL
 */

import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

class UserFaceEmbeddings {
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
      if (!/^[a-zA-Z0-9_]+$/.test(databaseOrDb)) {
        throw new Error("Invalid database name");
      }

      const pool = getDB();

      conn = await pool.getConnection();

      await conn.query("USE ??", [databaseOrDb]);
    } else if (databaseOrDb && typeof databaseOrDb.getConnection === "function") {
      conn = await databaseOrDb.getConnection();
    } else {
      throw new Error("Invalid database connection");
    }

    return conn;
  }

  // ───────────────────────────────
  // 🔍 Find By ID
  // ───────────────────────────────

  async findById(databaseOrDb = DEFAULT_DB, embedding_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM user_face_embeddings
        WHERE embedding_id = ?
        LIMIT 1
        `,
        [embedding_id],
      );

      return rows[0] || null;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🔍 Find By User
  // ───────────────────────────────

  async findByUserId(databaseOrDb = DEFAULT_DB, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM user_face_embeddings
        WHERE user_id = ?
        ORDER BY embedding_id DESC
        `,
        [user_id],
      );

      return rows;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 📋 Get All
  // ───────────────────────────────

  async getAll(databaseOrDb = DEFAULT_DB) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM user_face_embeddings
        ORDER BY embedding_id DESC
        `,
      );

      return rows;
    } finally {
      conn.release();
    }
  }
  // ───────────────────────────────
  // ➕ Add / Update Embedding
  // ───────────────────────────────

  async addEmbedding(
    databaseOrDb = DEFAULT_DB,
    { user_id, photo_id = null, embedding, model_name = "FaceNet", version = "1.0" },
    program = null,
  ) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [result] = await conn.query(
        `
      INSERT INTO user_face_embeddings
      (
        user_id,
        photo_id,
        embedding,
        model_name,
        version,
        program_code
      )
      VALUES
      (?, ?, ?, ?, ?, ?)

      ON DUPLICATE KEY UPDATE
        photo_id = VALUES(photo_id),
        embedding = VALUES(embedding),
        model_name = VALUES(model_name),
        version = VALUES(version),
        program_code = VALUES(program_code)
      `,
        [user_id, photo_id, JSON.stringify(embedding), model_name, version, programCode],
      );

      await conn.commit();

      notify({
        type: "success",
        code: "FACE_EMBEDDING_SAVED",
        message: "Embedding saved",
        data: {
          user_id,
          photo_id,
          program_code: programCode,
        },
        target: "all",
      });

      return result.insertId || user_id;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🗑 Delete
  // ───────────────────────────────

  async deleteEmbedding(databaseOrDb = DEFAULT_DB, embedding_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        DELETE FROM user_face_embeddings
        WHERE embedding_id = ?
        `,
        [embedding_id],
      );

      if (result.affectedRows === 0) {
        throw new Error("Embedding not found");
      }

      notify({
        type: "error",
        code: "FACE_EMBEDDING_DELETED",
        message: `embedding_id=${embedding_id}`,
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }
}

export default new UserFaceEmbeddings();
