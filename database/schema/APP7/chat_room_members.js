/**
 * ==========================================================
 * 📄 File: database/schema/APP7/chat_room_members.js
 * ==========================================================
 *
 * Function Index
 *
 * 1. initChatRoomMembersSchema(databaseName)
 *
 * Responsibility:
 * - Create chat_room_members table
 * - Auto migration support
 * - Foreign Keys
 * - Create indexes
 * - Notify schema status
 *
 * ==========================================================
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize chat_room_members table
 * @param {string} databaseName
 */
export async function initChatRoomMembersSchema(databaseName) {
  if (!databaseName || typeof databaseName !== "string") {
    throw new Error("Database name is required");
  }

  const pool = getDB();
  const connection = await pool.getConnection();

  try {
    await connection.query(`USE \`${databaseName}\``);

    /**
     * ==========================================================
     * Create Table
     * ==========================================================
     */
    await connection.query(`
  CREATE TABLE IF NOT EXISTS chat_room_members (

    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    room_id BIGINT NOT NULL,

    user_id INT NOT NULL,

    program_code VARCHAR(100)
      NOT NULL
      DEFAULT 'APP7',

    member_role VARCHAR(20)
      NOT NULL
      DEFAULT 'member',

    membership_status VARCHAR(20)
      NOT NULL
      DEFAULT 'pending',

    member_data JSON NULL,

    joined_at BIGINT NOT NULL
      DEFAULT (UNIX_TIMESTAMP()),

    approved_at BIGINT NULL,

    updated_at BIGINT NULL,

    UNIQUE KEY uq_room_user (room_id, user_id)

  ) ENGINE=InnoDB;
`);

    /**
     * ==========================================================
     * Migration : member_role
     * ==========================================================
     */

    const [memberRoleColumn] = await connection.query(`
      SHOW COLUMNS
      FROM chat_room_members
      LIKE 'member_role';
    `);

    if (memberRoleColumn.length === 0) {
      await connection.query(`
        ALTER TABLE chat_room_members
        ADD COLUMN member_role VARCHAR(20)
        NOT NULL
        DEFAULT 'member';
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_CHAT_ROOM_MEMBERS_MEMBER_ROLE_ADDED",
        message: `member_role column added to chat_room_members in ${databaseName}`,
        target: "all",
      });
    }

    /**
     * ==========================================================
     * Migration : membership_status
     * ==========================================================
     */

    const [membershipStatusColumn] = await connection.query(`
      SHOW COLUMNS
      FROM chat_room_members
      LIKE 'membership_status';
    `);

    if (membershipStatusColumn.length === 0) {
      await connection.query(`
        ALTER TABLE chat_room_members
        ADD COLUMN membership_status VARCHAR(20)
        NOT NULL
        DEFAULT 'pending';
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_CHAT_ROOM_MEMBERS_STATUS_ADDED",
        message: `membership_status column added to chat_room_members in ${databaseName}`,
        target: "all",
      });
    }

    /**
     * ==========================================================
     * Migration : member_data
     * ==========================================================
     */

    const [memberDataColumn] = await connection.query(`
      SHOW COLUMNS
      FROM chat_room_members
      LIKE 'member_data';
    `);

    if (memberDataColumn.length === 0) {
      await connection.query(`
        ALTER TABLE chat_room_members
        ADD COLUMN member_data JSON NULL;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_CHAT_ROOM_MEMBERS_DATA_ADDED",
        message: `member_data column added to chat_room_members in ${databaseName}`,
        target: "all",
      });
    }

    /**
     * ==========================================================
     * Migration : approved_at
     * ==========================================================
     */

    const [approvedAtColumn] = await connection.query(`
      SHOW COLUMNS
      FROM chat_room_members
      LIKE 'approved_at';
    `);

    if (approvedAtColumn.length === 0) {
      await connection.query(`
        ALTER TABLE chat_room_members
        ADD COLUMN approved_at BIGINT NULL;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_CHAT_ROOM_MEMBERS_APPROVED_AT_ADDED",
        message: `approved_at column added to chat_room_members in ${databaseName}`,
        target: "all",
      });
    }

    /**
     * ==========================================================
     * Migration : updated_at
     * ==========================================================
     */

    const [updatedAtColumn] = await connection.query(`
      SHOW COLUMNS
      FROM chat_room_members
      LIKE 'updated_at';
    `);

    if (updatedAtColumn.length === 0) {
      await connection.query(`
        ALTER TABLE chat_room_members
        ADD COLUMN updated_at BIGINT NULL;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_CHAT_ROOM_MEMBERS_UPDATED_AT_ADDED",
        message: `updated_at column added to chat_room_members in ${databaseName}`,
        target: "all",
      });
    }

    /**
     * ==========================================================
     * Indexes
     * ==========================================================
     */

    await connection
      .query(
        `
      CREATE INDEX idx_chat_room_members_room
      ON chat_room_members(room_id);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_chat_room_members_user
      ON chat_room_members(user_id);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
    CREATE INDEX idx_chat_room_members_program
    ON chat_room_members(program_code);
  `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_chat_room_members_status
      ON chat_room_members(membership_status);
    `,
      )
      .catch(() => {});

    /**
     * ==========================================================
     * Foreign Key : room_id
     * ==========================================================
     */

    const [roomFK] = await connection.query(
      `
      SELECT CONSTRAINT_NAME
      FROM information_schema.TABLE_CONSTRAINTS
      WHERE TABLE_SCHEMA = ?
        AND TABLE_NAME = 'chat_room_members'
        AND CONSTRAINT_NAME = 'fk_chat_room_members_room';
    `,
      [databaseName],
    );

    if (roomFK.length === 0) {
      await connection.query(`
        ALTER TABLE chat_room_members
        ADD CONSTRAINT fk_chat_room_members_room
        FOREIGN KEY (room_id)
        REFERENCES chat_rooms(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_CHAT_ROOM_MEMBERS_ROOM_FK_ADDED",
        message: `chat_room_members.room_id foreign key created`,
        target: "all",
      });
    }

    /**
     * ==========================================================
     * Ready
     * ==========================================================
     */

    notify({
      type: "success",
      code: "JS5_SCHEMA_CHAT_ROOM_MEMBERS_READY",
      message: `APP7.chat_room_members ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "JS5_SCHEMA_CHAT_ROOM_MEMBERS_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
