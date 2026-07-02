/**
 * ==========================================================
 * 📄 File: database/schema/APP7/message_attachments.js
 * ==========================================================
 *
 * Function Index
 *
 * 1. initMessageAttachmentsSchema(databaseName)
 *
 * Responsibility:
 * - Create message_attachments table
 * - Auto migration support
 * - Create indexes
 * - Create foreign key
 * - Notify schema status
 *
 * ==========================================================
 */

import { getDB } from "../../../config/database.js";
import { notify } from "../../../core/notifier.js";

/**
 * Initialize message_attachments table
 * @param {string} databaseName
 */
export async function initMessageAttachmentsSchema(databaseName) {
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
      CREATE TABLE IF NOT EXISTS message_attachments (

        id BIGINT AUTO_INCREMENT PRIMARY KEY,

        message_id BIGINT NOT NULL,

        file_name VARCHAR(255) NOT NULL,

        original_name VARCHAR(255) NULL,

        file_path VARCHAR(500) NOT NULL,

        mime_type VARCHAR(100) NULL,

        file_size BIGINT NULL,

        metadata JSON NULL,

        created_at BIGINT NOT NULL
          DEFAULT (UNIX_TIMESTAMP())

      ) ENGINE=InnoDB;
    `);

    /**
     * ==========================================================
     * Migration : metadata
     * ==========================================================
     */

    const [metadataColumn] = await connection.query(`
      SHOW COLUMNS
      FROM message_attachments
      LIKE 'metadata';
    `);

    if (metadataColumn.length === 0) {
      await connection.query(`
        ALTER TABLE message_attachments
        ADD COLUMN metadata JSON NULL;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_MESSAGE_ATTACHMENTS_METADATA_ADDED",
        message: `metadata column added to message_attachments in ${databaseName}`,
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
      CREATE INDEX idx_message_attachments_message
      ON message_attachments(message_id);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_message_attachments_file_name
      ON message_attachments(file_name);
    `,
      )
      .catch(() => {});

    /**
     * ==========================================================
     * Foreign Key : message_id
     * ==========================================================
     */

    const [messageFK] = await connection.query(
      `
      SELECT CONSTRAINT_NAME
      FROM information_schema.TABLE_CONSTRAINTS
      WHERE TABLE_SCHEMA = ?
        AND TABLE_NAME = 'message_attachments'
        AND CONSTRAINT_NAME = 'fk_message_attachments_message';
    `,
      [databaseName],
    );

    if (messageFK.length === 0) {
      await connection.query(`
        ALTER TABLE message_attachments
        ADD CONSTRAINT fk_message_attachments_message
        FOREIGN KEY (message_id)
        REFERENCES messages(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_MESSAGE_ATTACHMENTS_FK_ADDED",
        message: `message_attachments.message_id foreign key created`,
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
      code: "JS5_SCHEMA_MESSAGE_ATTACHMENTS_READY",
      message: `APP7.message_attachments ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "JS5_SCHEMA_MESSAGE_ATTACHMENTS_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
