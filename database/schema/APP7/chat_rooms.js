/**
 * ==========================================================
 * 📄 File: database/schema/APP7/chat_rooms.js
 * ==========================================================
 *
 * Function Index
 *
 * 1. initChatRoomsSchema(databaseName)
 *
 * Responsibility:
 * - Create chat_rooms table
 * - Auto migration support
 * - Create indexes
 * - Notify schema status
 *
 * ==========================================================
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize chat_rooms table
 * @param {string} databaseName
 */
export async function initChatRoomsSchema(databaseName) {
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
      CREATE TABLE IF NOT EXISTS chat_rooms (

        id BIGINT AUTO_INCREMENT PRIMARY KEY,

        room_name VARCHAR(255) NOT NULL,

        room_type VARCHAR(30)
          DEFAULT 'group',

        created_by INT NOT NULL,

        program_code VARCHAR(100)
          NOT NULL
          DEFAULT 'APP7',

        description JSON NULL,

        created_at BIGINT NOT NULL
          DEFAULT (UNIX_TIMESTAMP())

      ) ENGINE=InnoDB;
    `);

    /**
     * ==========================================================
     * Migration : description
     * ==========================================================
     */

    const [descriptionColumn] = await connection.query(`
      SHOW COLUMNS
      FROM chat_rooms
      LIKE 'description';
    `);

    if (descriptionColumn.length === 0) {
      await connection.query(`
        ALTER TABLE chat_rooms
        ADD COLUMN description JSON NULL;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_CHAT_ROOMS_DESCRIPTION_ADDED",
        message: `description column added to chat_rooms in ${databaseName}`,
        target: "all",
      });
    }

    /**
     * ==========================================================
     * Migration : room_type
     * ==========================================================
     */

    const [roomTypeColumn] = await connection.query(`
      SHOW COLUMNS
      FROM chat_rooms
      LIKE 'room_type';
    `);

    if (roomTypeColumn.length === 0) {
      await connection.query(`
        ALTER TABLE chat_rooms
        ADD COLUMN room_type VARCHAR(30)
        DEFAULT 'group';
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_CHAT_ROOMS_ROOM_TYPE_ADDED",
        message: `room_type column added to chat_rooms in ${databaseName}`,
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
      CREATE INDEX idx_chat_rooms_name
      ON chat_rooms(room_name);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_chat_rooms_type
      ON chat_rooms(room_type);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_chat_rooms_creator
      ON chat_rooms(created_by);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_chat_rooms_program
      ON chat_rooms(program_code);
    `,
      )
      .catch(() => {});

    /**
     * ==========================================================
     * Ready
     * ==========================================================
     */

    notify({
      type: "success",
      code: "JS5_SCHEMA_CHAT_ROOMS_READY",
      message: `APP7.chat_rooms ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "JS5_SCHEMA_CHAT_ROOMS_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
