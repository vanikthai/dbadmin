// models/APP7/chatRoom.js

import { getDB } from "../../config/database.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

class ChatRoom {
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
  // 📋 LIST

  async list(databaseOrDb = DEFAULT_DB, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [rows] = await conn.query(
        `
        SELECT *
        FROM chat_rooms
        WHERE program_code = ?
        ORDER BY id DESC
        LIMIT 20
        `,
        [programCode],
      );

      return rows.map((r) => ({
        ...r,
        description: this.safeParse(r.description),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📋 LIST BY CREATOR

  async listByCreator(databaseOrDb = DEFAULT_DB, created_by) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM chat_rooms
        WHERE created_by = ?
        ORDER BY id DESC
      `,
        [created_by],
      );

      return rows.map((r) => ({
        ...r,
        description: this.safeParse(r.description),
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
        FROM chat_rooms
        WHERE id = ?
      `,
        [id],
      );

      if (!rows.length) return null;

      return {
        ...rows[0],
        description: this.safeParse(rows[0].description),
      };
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND BY NAME

  async findByName(databaseOrDb = DEFAULT_DB, room_name, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [rows] = await conn.query(
        `
        SELECT *
        FROM chat_rooms
        WHERE room_name LIKE ?
          AND program_code = ?
        ORDER BY id DESC
      `,
        [`%${room_name}%`, programCode],
      );

      return rows.map((r) => ({
        ...r,
        description: this.safeParse(r.description),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ➕ ADD NEW

  async addNew(databaseOrDb = DEFAULT_DB, data, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [result] = await conn.query(
        `
        INSERT INTO chat_rooms
        (
          room_name,
          room_type,
          created_by,
          program_code,
          description
        )
        VALUES (?, ?, ?, ?, ?)
      `,
        [
          data.room_name,
          data.room_type || "group",
          data.created_by,
          programCode,
          JSON.stringify(data.description || {}),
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
        UPDATE chat_rooms
        SET
          room_name = ?,
          room_type = ?,
          description = ?
        WHERE id = ?
      `,
        [data.room_name, data.room_type, JSON.stringify(data.description || {}), id],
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
        DELETE FROM chat_rooms
        WHERE id = ?
      `,
        [id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new ChatRoom();
