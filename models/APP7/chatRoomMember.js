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
  async listByRoom(databaseOrDb = DEFAULT_DB, room_id, program = null) {
    console.log("listByRoom======program =", program);
    console.log("listByRoom======programCode =", programCode);

    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [rows] = await conn.query(
        `
      SELECT *
      FROM chat_room_members
      WHERE room_id = ?
      AND program_code = ?
      ORDER BY id ASC
      `,
        [room_id, programCode],
      );

      return rows.map((row) => {
        if (row.member_data && typeof row.member_data === "string") {
          try {
            row.member_data = JSON.parse(row.member_data);
            console.log(row.member_data);
          } catch {}
        }
        return row;
      });
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 📋 LIST USER ROOMS
  async listByUser(databaseOrDb = DEFAULT_DB, user_id, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [rows] = await conn.query(
        `
      SELECT
        m.*,

        (
          SELECT COUNT(*)
          FROM chat_room_members cm
          WHERE cm.room_id = m.room_id
            AND cm.program_code = ?
            AND cm.membership_status = 'approved'
        ) AS member_count

      FROM chat_room_members m

      WHERE m.user_id = ?
        AND m.program_code = ?
        AND m.membership_status = 'approved'

      ORDER BY m.id DESC;
      `,
        [programCode, user_id, programCode],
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

  // 👥 LIST ROOM MEMBERS
  async listRoomMembers(databaseOrDb = DEFAULT_DB, room_id, program = null) {
    console.log("listRoomMembers======program =", program);
    console.log("listRoomMembers======programCode =", programCode);

    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [rows] = await conn.query(
        `
      SELECT

          room_id,
          user_id,

          JSON_UNQUOTE(JSON_EXTRACT(member_data,'$.room_name'))         AS room_name,
          JSON_UNQUOTE(JSON_EXTRACT(member_data,'$.username'))          AS username,
          JSON_UNQUOTE(JSON_EXTRACT(member_data,'$.profile_picture'))   AS profile_picture,
          JSON_UNQUOTE(JSON_EXTRACT(member_data,'$.role'))              AS role,
          JSON_UNQUOTE(JSON_EXTRACT(member_data,'$.id_unit'))           AS id_unit,

          member_role,
          membership_status,
          approved_at,
          created_at,
          updated_at

      FROM chat_room_members

      WHERE room_id = ?
        AND program_code = ?
        AND membership_status = 'approved'

      ORDER BY id ASC;
      `,
        [room_id, programCode],
      );
      console.log(rows);
      return rows;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // 🔍 CHECK MEMBER
  async isMember(databaseOrDb = DEFAULT_DB, room_id, user_id, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    const programCode = program?.program_code;

    console.log("isMember======program =", program);
    console.log("isMember======programCode =", programCode);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [rows] = await conn.query(
        `
            SELECT 1
            FROM chat_room_members
            WHERE room_id = ?
              AND user_id = ?
              AND program_code = ?
              AND membership_status = 'approved'
            LIMIT 1
            `,
        [room_id, user_id, programCode],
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
  async joinRoom(databaseOrDb = DEFAULT_DB, data, program = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const programCode = program?.program_code;

      if (!programCode) {
        throw new Error("Program code is required");
      }

      const [result] = await conn.query(
        `
      INSERT INTO chat_room_members
      (
        room_id,
        user_id,
        program_code,
        member_role,
        membership_status,
        member_data,
        approved_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          data.room_id,
          data.user_id,
          programCode,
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
  // ==========================================================
  // LEAVE ROOM
  // - Remove user's messages from room
  // - Remove member from room
  // - Room management is handled by the room owner
  // ==========================================================
  async leaveRoom(databaseOrDb = DEFAULT_DB, room_id, user_id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      /**
       * ----------------------------------------------------------
       * Remove all messages created by this user in this room
       * ----------------------------------------------------------
       */
      const [messageResult] = await conn.query(
        `
      DELETE
      FROM messages
      WHERE room_id = ?
        AND sender_id = ?
      `,
        [room_id, user_id],
      );

      /**
       * ----------------------------------------------------------
       * Remove member from room
       * ----------------------------------------------------------
       */
      const [memberResult] = await conn.query(
        `
      DELETE
      FROM chat_room_members
      WHERE room_id = ?
        AND user_id = ?
      `,
        [room_id, user_id],
      );

      if (memberResult.affectedRows === 0) {
        await conn.rollback();

        return {
          success: false,
          message: "Member not found.",
        };
      }

      await conn.commit();

      return {
        success: true,
        deletedMember: memberResult.affectedRows,
        deletedMessages: messageResult.affectedRows,
      };
    } catch (err) {
      await conn.rollback();
      throw err;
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

  /* =====================================
   * UPDATE MEMBER DATA
   * ===================================== */

  async updateMemberData(databaseOrDb = DEFAULT_DB, room_id, user_id, updates = {}) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT member_data
        FROM chat_room_members
        WHERE room_id = ?
        AND user_id = ?
        LIMIT 1
        `,
        [room_id, user_id],
      );

      if (!rows.length) {
        return false;
      }

      let memberData = {};

      if (rows[0].member_data) {
        try {
          memberData = typeof rows[0].member_data === "string" ? JSON.parse(rows[0].member_data) : rows[0].member_data;
        } catch {
          memberData = {};
        }
      }

      memberData = {
        ...memberData,
        ...updates,
      };

      await conn.query(
        `
        UPDATE chat_room_members
        SET
            member_data = ?,
            updated_at = ?
        WHERE room_id = ?
        AND user_id = ?
        `,
        [JSON.stringify(memberData), Math.floor(Date.now() / 1000), room_id, user_id],
      );

      return memberData;
    } finally {
      if (conn.release) conn.release();
    }
  }

  /* =====================================
   * CLEAR MEMBER SIGNAL
   * ===================================== */
  async clearMemberSignal(databaseOrDb = DEFAULT_DB, room_id, user_id, last_message_id = null) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const now = Math.floor(Date.now() / 1000);

      console.log("clearMemberSignal", {
        room_id,
        user_id,
        last_message_id,
      });

      const [result] = await conn.query(
        `
            UPDATE
                chat_room_members
            SET

                member_data = JSON_SET(

                    COALESCE(member_data, JSON_OBJECT()),

                    '$.chat.has_new', false,

                    '$.chat.unread_count', 0,

                    '$.chat.last_read_message_id', ?,

                    '$.chat.last_read_time', ?

                ),

                updated_at = ?

            WHERE

                room_id = ?

                AND user_id = ?

                AND membership_status = 'approved'
            `,
        [last_message_id, now, now, room_id, user_id],
      );

      console.log("clearMemberSignal RESULT", {
        affectedRows: result.affectedRows,
        changedRows: result.changedRows,
        warningStatus: result.warningStatus,
      });

      return result.affectedRows > 0;
    } finally {
      if (conn.release) conn.release();
    }
  }
}

export default new ChatRoomMember();
