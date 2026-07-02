/**
 * ==========================================================
 * 📄 File: database/schema/APP7/messages.js
 * ==========================================================
 *
 * Function Index
 *
 * 1. initMessagesSchema(databaseName)
 *
 * Responsibility:
 * - Create messages table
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
 * Initialize messages table
 * @param {string} databaseName
 */
export async function initMessagesSchema(databaseName) {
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
      CREATE TABLE IF NOT EXISTS messages (

        id BIGINT AUTO_INCREMENT PRIMARY KEY,

        room_id BIGINT NOT NULL,

        sender_id INT NOT NULL,

        message_type VARCHAR(30)
          DEFAULT 'text',

        content LONGTEXT,

        metadata JSON NULL,

        reply_message_id BIGINT NULL,

        is_deleted TINYINT(1)
          DEFAULT 0,

        created_at BIGINT NOT NULL
          DEFAULT (UNIX_TIMESTAMP()),

        updated_at BIGINT NULL

      ) ENGINE=InnoDB;
    `);

    /**
     * ==========================================================
     * Migration : metadata
     * ==========================================================
     */

    const [metadataColumn] = await connection.query(`
      SHOW COLUMNS
      FROM messages
      LIKE 'metadata';
    `);

    if (metadataColumn.length === 0) {
      await connection.query(`
        ALTER TABLE messages
        ADD COLUMN metadata JSON NULL;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_MESSAGES_METADATA_ADDED",
        message: `metadata column added to messages in ${databaseName}`,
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
      CREATE INDEX idx_messages_room
      ON messages(room_id);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_messages_sender
      ON messages(sender_id);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_messages_created
      ON messages(created_at);
    `,
      )
      .catch(() => {});

    /**
     * ==========================================================
     * Foreign Key : room_id
     * chat_rooms(id)
     * ON DELETE CASCADE
     * ==========================================================
     */

    const [roomFK] = await connection.query(
      `
      SELECT CONSTRAINT_NAME
      FROM information_schema.TABLE_CONSTRAINTS
      WHERE TABLE_SCHEMA = ?
        AND TABLE_NAME = 'messages'
        AND CONSTRAINT_NAME = 'fk_messages_room';
    `,
      [databaseName],
    );

    if (roomFK.length === 0) {
      await connection.query(`
        ALTER TABLE messages
        ADD CONSTRAINT fk_messages_room
        FOREIGN KEY (room_id)
        REFERENCES chat_rooms(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_MESSAGES_ROOM_FK_ADDED",
        message: `messages.room_id foreign key created`,
        target: "all",
      });
    }

    /**
     * ==========================================================
     * Foreign Key : reply_message_id
     * messages(id)
     * ON DELETE SET NULL
     * ==========================================================
     */

    const [replyFK] = await connection.query(
      `
      SELECT CONSTRAINT_NAME
      FROM information_schema.TABLE_CONSTRAINTS
      WHERE TABLE_SCHEMA = ?
        AND TABLE_NAME = 'messages'
        AND CONSTRAINT_NAME = 'fk_messages_reply';
    `,
      [databaseName],
    );

    if (replyFK.length === 0) {
      await connection.query(`
        ALTER TABLE messages
        ADD CONSTRAINT fk_messages_reply
        FOREIGN KEY (reply_message_id)
        REFERENCES messages(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_MESSAGES_REPLY_FK_ADDED",
        message: `messages.reply_message_id foreign key created`,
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
      code: "JS5_SCHEMA_MESSAGES_READY",
      message: `APP7.messages ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "JS5_SCHEMA_MESSAGES_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
