// models/APP7/messageAttachment.js

import { getDB } from "../../config/database.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

class MessageAttachment {
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
      const pool = getDB();

      conn = await pool.getConnection();

      await conn.query("USE ??", [DEFAULT_DB]);
    } else if (databaseOrDb?.getConnection) {
      conn = await databaseOrDb.getConnection();
    } else if (databaseOrDb?.query) {
      conn = databaseOrDb;
    } else {
      throw new Error("Invalid database connection");
    }

    return conn;
  }

  // 🔧 SAFE JSON PARSE

  safeParse(value) {
    if (!value) return {};

    if (typeof value === "object") return value;

    try {
      return JSON.parse(value);
    } catch {
      return {};
    }
  }

  // 📋 LIST BY MESSAGE

  async listByMessage(databaseOrDb = DEFAULT_DB, message_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM message_attachments
        WHERE message_id = ?
        ORDER BY id ASC
      `,
        [message_id],
      );

      return rows.map((r) => ({
        ...r,
        metadata: this.safeParse(r.metadata),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📋 LIST ALL

  async list(databaseOrDb = DEFAULT_DB) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(`
        SELECT *
        FROM message_attachments
        ORDER BY id DESC
      `);

      return rows.map((r) => ({
        ...r,
        metadata: this.safeParse(r.metadata),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND BY ID

  async findById(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM message_attachments
        WHERE id = ?
      `,
        [id],
      );

      if (!rows.length) return null;

      return {
        ...rows[0],
        metadata: this.safeParse(rows[0].metadata),
      };
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ➕ ADD NEW

  async addNew(databaseOrDb = DEFAULT_DB, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        INSERT INTO message_attachments
        (
          message_id,
          file_name,
          original_name,
          file_path,
          mime_type,
          file_size,
          metadata
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
        [
          data.message_id,
          data.file_name,
          data.original_name || null,
          data.file_path,
          data.mime_type || null,
          data.file_size || 0,
          JSON.stringify(data.metadata || {}),
        ],
      );

      return result.insertId;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ✏️ UPDATE

  async update(databaseOrDb = DEFAULT_DB, id, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        UPDATE message_attachments
        SET
          file_name = ?,
          original_name = ?,
          file_path = ?,
          mime_type = ?,
          file_size = ?,
          metadata = ?
        WHERE id = ?
      `,
        [
          data.file_name,
          data.original_name,
          data.file_path,
          data.mime_type,
          data.file_size,
          JSON.stringify(data.metadata || {}),
          id,
        ],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ❌ DELETE

  async delete(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        DELETE
        FROM message_attachments
        WHERE id = ?
      `,
        [id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ❌ DELETE BY MESSAGE

  async deleteByMessage(databaseOrDb = DEFAULT_DB, message_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        DELETE
        FROM message_attachments
        WHERE message_id = ?
      `,
        [message_id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new MessageAttachment();
