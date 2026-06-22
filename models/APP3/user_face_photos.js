/**
 * 📄 File: models/APP3/user_face_photos.js
 * Program: APP3
 * Database: MySQL
 */

import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP3;

class UserFacePhotos {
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
  // 🔍 Find By Photo ID
  // ───────────────────────────────

  async findById(databaseOrDb = DEFAULT_DB, photo_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM user_face_photos
        WHERE photo_id = ?
        LIMIT 1
        `,
        [photo_id],
      );

      return rows[0] || null;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🔍 Find By User ID
  // ───────────────────────────────

  async findByUserId(databaseOrDb = DEFAULT_DB, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM user_face_photos
        WHERE user_id = ?
        ORDER BY created_at DESC
        `,
        [user_id],
      );

      return rows;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 📋 Get All Photos
  // ───────────────────────────────

  async getAll(databaseOrDb = DEFAULT_DB) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM user_face_photos
        ORDER BY photo_id DESC
        `,
      );

      return rows;
    } finally {
      conn.release();
    }
  }
  // ───────────────────────────────
  // ➕ Add / Update Face Photo
  // ───────────────────────────────

  async addPhoto(databaseOrDb = DEFAULT_DB, { user_id, filename, file_path, status = "active" }) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      const [user] = await conn.query(
        `
      SELECT id
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
        [user_id],
      );

      if (!user.length) {
        throw new Error("User not found");
      }

      const [result] = await conn.query(
        `
      INSERT INTO user_face_photos
      (
        user_id,
        filename,
        file_path,
        status
      )
      VALUES
      (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        filename = VALUES(filename),
        file_path = VALUES(file_path),
        status = VALUES(status)
      `,
        [user_id, filename, file_path, status],
      );

      await conn.commit();

      notify({
        type: "success",
        code: "FACE_PHOTO_SAVED",
        message: `Face photo saved`,
        data: {
          user_id,
          filename,
          file_path,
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
  // 🔧 Update Status
  // ───────────────────────────────

  async updateStatus(databaseOrDb = DEFAULT_DB, photo_id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        UPDATE user_face_photos
        SET status = ?
        WHERE photo_id = ?
        `,
        [status, photo_id],
      );

      if (result.affectedRows === 0) {
        throw new Error("Photo not found");
      }

      notify({
        type: "warning",
        code: "FACE_PHOTO_STATUS_UPDATED",
        message: `photo_id=${photo_id} status=${status}`,
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }

  // ───────────────────────────────
  // 🗑 Delete Photo
  // ───────────────────────────────

  async deletePhoto(databaseOrDb = DEFAULT_DB, photo_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        DELETE FROM user_face_photos
        WHERE photo_id = ?
        `,
        [photo_id],
      );

      if (result.affectedRows === 0) {
        throw new Error("Photo not found");
      }

      notify({
        type: "error",
        code: "FACE_PHOTO_DELETED",
        message: `photo_id=${photo_id} deleted`,
        target: "all",
      });

      return true;
    } finally {
      conn.release();
    }
  }
}

export default new UserFacePhotos();
