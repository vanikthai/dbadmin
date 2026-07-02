/**
 * ==========================================================
 * 📄 File: database/schema/APP7/message_reads.js
 * ==========================================================
 *
 * Function Index
 *
 * 1. initMessageReadsSchema(databaseName)
 *
 * Responsibility:
 * - Create message_reads table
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
 * Initialize message_reads table
 * @param {string} databaseName
 */
export async function initMessageReadsSchema(databaseName) {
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
      CREATE TABLE IF NOT EXISTS message_reads (

        id BIGINT AUTO_INCREMENT PRIMARY KEY,

        message_id BIGINT NOT NULL,

        user_id INT NOT NULL,

        read_at BIGINT NOT NULL
          DEFAULT (UNIX_TIMESTAMP())

      ) ENGINE=InnoDB;
    `);

    /**
     * ==========================================================
     * UNIQUE
     * ==========================================================
     */

    await connection
      .query(
        `
      CREATE UNIQUE INDEX uq_message_reads
      ON message_reads(message_id, user_id);
    `,
      )
      .catch(() => {});

    /**
     * ==========================================================
     * Indexes
     * ==========================================================
     */

    await connection
      .query(
        `
      CREATE INDEX idx_message_reads_message
      ON message_reads(message_id);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_message_reads_user
      ON message_reads(user_id);
    `,
      )
      .catch(() => {});

    await connection
      .query(
        `
      CREATE INDEX idx_message_reads_user_message
      ON message_reads(user_id, message_id);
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
        AND TABLE_NAME = 'message_reads'
        AND CONSTRAINT_NAME = 'fk_message_reads_message';
    `,
      [databaseName],
    );

    if (messageFK.length === 0) {
      await connection.query(`
        ALTER TABLE message_reads
        ADD CONSTRAINT fk_message_reads_message
        FOREIGN KEY (message_id)
        REFERENCES messages(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE;
      `);

      notify({
        type: "info",
        code: "JS5_SCHEMA_MESSAGE_READS_FK_ADDED",
        message: `message_reads.message_id foreign key created`,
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
      code: "JS5_SCHEMA_MESSAGE_READS_READY",
      message: `APP7.message_reads ready in ${databaseName}`,
      target: "all",
    });

    return true;
  } catch (err) {
    notify({
      type: "error",
      code: "JS5_SCHEMA_MESSAGE_READS_FAILED",
      message: err.message,
      target: "all",
    });

    throw err;
  } finally {
    connection.release();
  }
}
