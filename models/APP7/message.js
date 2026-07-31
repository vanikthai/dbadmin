// models/APP7/message.js

import { getDB } from "../../config/database.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

class Message {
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
  /* =====================================
   * LIST BY ROOM
   * ===================================== */

  async listByRoom(databaseOrDb = DEFAULT_DB, room_id, before_id = null, after_id = null, limit = 30) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      // STEP 1 : Load Messages
      const { messages, hasMore } = await this.loadMessages(conn, room_id, before_id, after_id, limit);

      // ไม่มีข้อความ
      if (!messages.length) {
        return {
          messages: [],
          hasMore: false,
        };
      }

      // STEP 2 : Read Counts
      const reads = await this.loadReadCounts(
        conn,
        messages.map((m) => Number(m.id)),
      );

      // STEP 3 : Build Map
      const readMap = this.buildReadMap(reads);

      // STEP 4 : Merge
      const result = this.mergeReadCounts(messages, readMap);

      return {
        messages: result,
        hasMore,
      };
    } finally {
      if (conn.release) {
        conn.release();
      }
    }
  }

  /* =====================================
   * LIST RECENT
   * ===================================== */

  async listRecent(databaseOrDb = DEFAULT_DB, room_id, limit = 50) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT *
      FROM messages
      WHERE room_id = ?
      AND is_deleted = 0
      ORDER BY id DESC
      LIMIT ?
      `,
        [room_id, Number(limit)],
      );

      rows.reverse();

      return this.normalizeMessages(rows);
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND BY ID
  /* =====================================
   * FIND BY ID
   * ===================================== */

  async findById(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT *
      FROM messages
      WHERE id = ?
      `,
        [id],
      );

      if (!rows.length) {
        return null;
      }

      return this.normalizeMessages(rows)[0];
    } finally {
      if (conn.release) conn.release();
    }
  }

  /* =====================================
   * LIST BY SENDER
   * ===================================== */

  async listBySender(databaseOrDb = DEFAULT_DB, sender_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT *
      FROM messages
      WHERE sender_id = ?
      AND is_deleted = 0
      ORDER BY id DESC
      `,
        [sender_id],
      );

      return this.normalizeMessages(rows);
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ➕ ADD NEW MESSAGE

  async addNew(databaseOrDb = DEFAULT_DB, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
      INSERT INTO messages
      (
        room_id,
        sender_id,
        message_type,
        content,
        metadata,
        reply_message_id
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `,
        [
          data.room_id,
          data.sender_id,
          data.message_type || "text",
          data.content || "",
          JSON.stringify(data.metadata || {}),
          data.reply_message_id ?? null,
        ],
      );

      /* =====================================
       * UPDATE MEMBER SIGNAL
       * สมาชิกทุกคนในห้อง (ยกเว้นผู้ส่ง)
       * ===================================== */

      const now = Math.floor(Date.now() / 1000);

      const [members] = await conn.query(
        `
      SELECT
        id,
        member_data
      FROM
        chat_room_members
      WHERE
        room_id = ?
        AND user_id <> ?
        AND membership_status = 'approved'
    `,
        [data.room_id, data.sender_id],
      );

      for (const member of members) {
        let memberData = {};

        if (member.member_data) {
          try {
            memberData = typeof member.member_data === "string" ? JSON.parse(member.member_data) : member.member_data;
          } catch {
            memberData = {};
          }
        }

        memberData.chat ??= {};

        memberData.chat.has_new = true;
        memberData.chat.last_message_id = result.insertId;
        memberData.chat.last_message_time = now;
        memberData.chat.unread_count = Number(memberData.chat.unread_count || 0) + 1;

        await conn.query(
          `
        UPDATE
          chat_room_members
        SET
          member_data = ?,
          updated_at = ?
        WHERE
          id = ?
      `,
          [JSON.stringify(memberData), now, member.id],
        );
      }

      return result.insertId;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ✏️ UPDATE MESSAGE

  async update(databaseOrDb = DEFAULT_DB, id, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      // 📄 Read current message
      const [rows] = await conn.query(
        `
      SELECT metadata
      FROM messages
      WHERE id = ?
      `,
        [id],
      );

      if (!rows.length) {
        throw new Error("Message not found");
      }

      // 🔧 Merge metadata
      const currentMetadata = this.safeParse(rows[0].metadata);

      const metadata = {
        ...currentMetadata,
        ...(data.metadata || {}),
        edited: true,
        edited_at: Date.now(),
      };

      await conn.query(
        `
      UPDATE messages
      SET
        content = ?,
        metadata = ?,
        updated_at = UNIX_TIMESTAMP()
      WHERE id = ?
      `,
        [data.content, JSON.stringify(metadata), id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
  // 🗑️ SOFT DELETE

  async softDelete(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
      UPDATE messages
      SET
        is_deleted = 1,
        updated_at = UNIX_TIMESTAMP()
      WHERE id = ?
      `,
        [id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ❌ HARD DELETE

  async delete(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        DELETE
        FROM messages
        WHERE id = ?
      `,
        [id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  async deleteExpired(databaseOrDb = DEFAULT_DB, days = 3) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const seconds = Number(days) * 24 * 60 * 60;

      const [result] = await conn.query(
        `
            DELETE
            FROM messages
            WHERE created_at < UNIX_TIMESTAMP() - ?
        `,
        [seconds],
      );

      return result.affectedRows;
    } finally {
      if (conn.release) {
        conn.release();
      }
    }
  }

  /* =====================================
   * LOAD MESSAGES
   * ===================================== */

  async loadMessages(conn, room_id, before_id = null, after_id = null, limit = 30) {
    let sql = `
    SELECT *
    FROM messages
    WHERE
      room_id = ?
      AND is_deleted = 0
  `;

    const params = [Number(room_id)];

    // โหลดข้อความเก่ากว่า
    if (before_id !== null && before_id !== undefined) {
      sql += `
      AND id < ?
    `;
      params.push(Number(before_id));
    }

    // โหลดข้อความใหม่กว่า
    if (after_id !== null && after_id !== undefined) {
      sql += `
      AND id > ?
    `;
      params.push(Number(after_id));
    }

    sql += `
    ORDER BY id DESC
    LIMIT ?
  `;

    // โหลดเพิ่มมาอีก 1 รายการ
    params.push(Number(limit) + 1);

    const [rows] = await conn.query(sql, params);

    const hasMore = rows.length > Number(limit);

    if (hasMore) {
      rows.pop();
    }

    rows.reverse();

    return {
      messages: rows,
      hasMore,
    };
  }

  /* =====================================
   * LOAD READ COUNTS
   * ===================================== */

  async loadReadCounts(conn, messageIds = []) {
    if (!Array.isArray(messageIds) || !messageIds.length) {
      return [];
    }

    const placeholders = messageIds.map(() => "?").join(",");

    const [rows] = await conn.query(
      `
    SELECT
      message_id,
      COUNT(DISTINCT user_id) AS read_count

    FROM message_reads

    WHERE
      message_id IN (${placeholders})

    GROUP BY message_id
    `,
      messageIds,
    );

    return rows.map((row) => ({
      message_id: Number(row.message_id),
      read_count: Number(row.read_count || 0),
    }));
  }

  /* =====================================
   * BUILD READ MAP
   * ===================================== */

  buildReadMap(reads = []) {
    const readMap = new Map();

    if (!Array.isArray(reads)) {
      return readMap;
    }

    reads.forEach((row) => {
      readMap.set(Number(row.message_id), Number(row.read_count || 0));
    });

    return readMap;
  }

  /* =====================================
   * MERGE READ COUNTS
   * ===================================== */

  mergeReadCounts(messages = [], readMap = new Map()) {
    if (!Array.isArray(messages)) {
      return [];
    }

    const merged = messages.map((message) => ({
      ...message,
      read_count: readMap.get(Number(message.id)) || 0,
    }));

    return this.normalizeMessages(merged);
  }

  /* =====================================
   * NORMALIZE MESSAGES
   * ===================================== */

  normalizeMessages(messages = []) {
    if (!Array.isArray(messages)) {
      return [];
    }

    return messages.map((message) => ({
      ...message,
      metadata: this.safeParse(message.metadata),
    }));
  }
  /* =====================================
   * SAFE JSON STRINGIFY
   * ===================================== */

  safeStringify(value) {
    try {
      return JSON.stringify(value ?? {});
    } catch {
      return "{}";
    }
  }
  /* =====================================
   * NORMALIZE MESSAGE
   * ===================================== */

  normalizeMessage(message = null) {
    if (!message) {
      return null;
    }

    return {
      ...message,
      metadata: this.safeParse(message.metadata),
    };
  }

  /* =====================================
   * LIST BY SENDER
   * ===================================== */

  async listBySender(databaseOrDb = DEFAULT_DB, sender_id, limit = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      let sql = `
      SELECT *
      FROM messages
      WHERE
        sender_id = ?
        AND is_deleted = 0
      ORDER BY id DESC
    `;

      const params = [Number(sender_id)];

      if (limit !== null && limit !== undefined) {
        sql += `
        LIMIT ?
      `;
        params.push(Number(limit));
      }

      const [rows] = await conn.query(sql, params);

      return this.normalizeMessages(rows);
    } finally {
      if (conn.release) {
        conn.release();
      }
    }
  }
}

export default new Message();
