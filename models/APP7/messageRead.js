// models/APP7/messageRead.js

import { getDB } from "../../config/database.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

class MessageRead {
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

  // 📋 LIST BY MESSAGE

  async listByMessage(databaseOrDb = DEFAULT_DB, message_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM message_reads
        WHERE message_id = ?
        ORDER BY id ASC
      `,
        [message_id],
      );

      return rows;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📋 LIST BY USER

  async listByUser(databaseOrDb = DEFAULT_DB, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM message_reads
        WHERE user_id = ?
        ORDER BY id DESC
      `,
        [user_id],
      );

      return rows;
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
        FROM message_reads
        WHERE id = ?
      `,
        [id],
      );

      return rows.length ? rows[0] : null;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 CHECK READ STATUS

  async isRead(databaseOrDb = DEFAULT_DB, message_id, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT id
        FROM message_reads
        WHERE message_id = ?
        AND user_id = ?
        LIMIT 1
      `,
        [message_id, user_id],
      );

      return rows.length > 0;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ➕ MARK AS READ ADD

  async markAsRead(databaseOrDb = DEFAULT_DB, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      console.log("📖 markAsRead()", data);

      const [result] = await conn.query(
        `
            INSERT INTO message_reads
            (
                message_id,
                user_id,
                read_at
            )
            VALUES (?, ?, UNIX_TIMESTAMP())

            ON DUPLICATE KEY UPDATE

                read_at = UNIX_TIMESTAMP()
            `,
        [data.message_id, data.user_id],
      );

      console.log("📖 markAsRead result", result);

      return result;
    } catch (err) {
      console.error("❌ markAsRead()", err);

      throw err;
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
        FROM message_reads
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
        FROM message_reads
        WHERE message_id = ?
      `,
        [message_id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔢 COUNT READERS

  async countReaders(databaseOrDb = DEFAULT_DB, message_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [[row]] = await conn.query(
        `
      SELECT COUNT(*) AS total
      FROM message_reads
      WHERE message_id = ?
      `,
        [message_id],
      );

      return row.total;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📋 LIST UNREAD

  async listUnread(databaseOrDb = DEFAULT_DB, room_id, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT m.*

      FROM messages m

      LEFT JOIN message_reads mr
        ON mr.message_id = m.id
       AND mr.user_id = ?

      WHERE
        m.room_id = ?
        AND m.is_deleted = 0
        AND mr.id IS NULL

      ORDER BY m.id ASC
      `,
        [user_id, room_id],
      );

      return rows;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📊 MESSAGE STATUS

  async getMessageStatus(databaseOrDb = DEFAULT_DB, message_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [[row]] = await conn.query(
        `
        SELECT
          m.id AS message_id,
          m.room_id,
          COUNT(DISTINCT mr.user_id) AS read_count

        FROM messages m

        LEFT JOIN message_reads mr
          ON mr.message_id = m.id

        WHERE
          m.id = ?

        GROUP BY
          m.id,
          m.room_id
      `,
        [message_id],
      );

      return (
        row || {
          message_id,
          room_id: null,
          read_count: 0,
        }
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new MessageRead();
