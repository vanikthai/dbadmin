// models/APP7/chatRoomMember.js

import { getDB } from "../../config/database.js";
import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

class ChatRoomMember {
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

  // 📋 LIST ALL MEMBERS IN ROOM
  async listByRoom(databaseOrDb = DEFAULT_DB, room_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT *
      FROM chat_room_members
      WHERE room_id = ?
      ORDER BY id ASC
    `,
        [room_id],
      );

      return rows.map((row) => {
        if (row.member_data && typeof row.member_data === "string") {
          try {
            row.member_data = JSON.parse(row.member_data);
          } catch {}
        }

        return row;
      });
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📋 LIST USER ROOMS
  async listByUser(databaseOrDb = DEFAULT_DB, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT *
      FROM chat_room_members
      WHERE user_id = ?
       AND membership_status = 'approved'
      ORDER BY id DESC
    `,
        [user_id],
      );

      return rows.map((row) => {
        if (row.member_data && typeof row.member_data === "string") {
          try {
            row.member_data = JSON.parse(row.member_data);
          } catch {}
        }

        return row;
      });
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 CHECK MEMBER
  async isMember(databaseOrDb = DEFAULT_DB, room_id, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT 1
      FROM chat_room_members
      WHERE room_id = ?
      AND user_id = ?
      AND membership_status = 'approved'
      LIMIT 1
    `,
        [room_id, user_id],
      );

      return rows.length > 0;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 FIND MEMBER
  async findById(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT *
      FROM chat_room_members
      WHERE id = ?
    `,
        [id],
      );

      if (!rows.length) return null;

      const row = rows[0];

      if (row.member_data && typeof row.member_data === "string") {
        try {
          row.member_data = JSON.parse(row.member_data);
        } catch {}
      }

      return row;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ➕ JOIN ROOM
  async joinRoom(databaseOrDb = DEFAULT_DB, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
      INSERT INTO chat_room_members
      (
        room_id,
        user_id,
        member_role,
        membership_status,
        member_data,
        approved_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
        [
          data.room_id,
          data.user_id,
          data.member_role || "member",
          data.membership_status || "pending",
          data.member_data ? JSON.stringify(data.member_data) : null,
          data.membership_status === "approved" ? Math.floor(Date.now() / 1000) : null,
          Math.floor(Date.now() / 1000),
        ],
      );

      return result.insertId;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ✏️ UPDATE ROLE
  async update(databaseOrDb = DEFAULT_DB, id, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
      UPDATE chat_room_members
      SET
        member_role = ?,
        membership_status = ?,
        member_data = ?,
        updated_at = ?,
        approved_at = CASE
          WHEN ? = 'approved'
          AND approved_at IS NULL
          THEN ?
          ELSE approved_at
        END
      WHERE id = ?
    `,
        [
          data.member_role,
          data.membership_status,
          data.member_data ? JSON.stringify(data.member_data) : null,
          Math.floor(Date.now() / 1000),
          data.membership_status,
          Math.floor(Date.now() / 1000),
          id,
        ],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ❌ LEAVE ROOM

  async leaveRoom(databaseOrDb = DEFAULT_DB, room_id, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        DELETE
        FROM chat_room_members
        WHERE room_id = ?
        AND user_id = ?
      `,
        [room_id, user_id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ❌ DELETE BY ID

  async delete(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.query(
        `
        DELETE
        FROM chat_room_members
        WHERE id = ?
      `,
        [id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
  // approveMember
  async approveMember(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const now = Math.floor(Date.now() / 1000);

      await conn.query(
        `
      UPDATE chat_room_members
      SET
        membership_status = 'approved',
        approved_at = ?,
        updated_at = ?
      WHERE id = ?
    `,
        [now, now, id],
      );
    } finally {
      if (conn.release) conn.release();
    }
  }
  //listPendingMembers

  async listPendingMembers(databaseOrDb = DEFAULT_DB, room_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
      SELECT *
      FROM chat_room_members
      WHERE room_id = ?
      AND membership_status = 'pending'
      ORDER BY id ASC
    `,
        [room_id],
      );

      return rows;
    } finally {
      if (conn.release) conn.release();
    }
  }

  /* =====================================
   * UPDATE MEMBERSHIP STATUS
   * ===================================== */

  async updateMembershipStatus(databaseOrDb = DEFAULT_DB, id, membershipStatus) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const now = Math.floor(Date.now() / 1000);

      await conn.query(
        `
            UPDATE
                chat_room_members
            SET

                membership_status = ?,

                updated_at = ?,

                approved_at = CASE

                    WHEN ? = 'approved'
                    AND approved_at IS NULL

                    THEN ?

                    ELSE approved_at

                END

            WHERE
                id = ?
            `,
        [membershipStatus, now, membershipStatus, now, id],
      );
    } finally {
      if (conn.release) {
        conn.release();
      }
    }
  }
}

export default new ChatRoomMember();
