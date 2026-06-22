/**
 * 📄 File: models/APP5/checkpointService.js
 * Program: APP5
 */

import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP5;

class CheckpointService {
  /**
   * Resolve DB connection
   */
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
      const databaseName = databaseOrDb;

      if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
        throw new Error("Invalid database name");
      }

      const pool = getDB();
      conn = await pool.getConnection();

      await conn.query("USE ??", [databaseName]);
    } else if (databaseOrDb && typeof databaseOrDb.getConnection === "function") {
      conn = await databaseOrDb.getConnection();
    } else {
      throw new Error("Invalid database connection");
    }

    return conn;
  }

  /**
   * Create Checkpoint
   */
  async createCheckpoint(databaseOrDb = DEFAULT_DB, checkpoint) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [res] = await conn.query(`INSERT INTO checkpoints (checkpoint) VALUES (?)`, [checkpoint]);

      return res.insertId;
    } finally {
      conn.release();
    }
  }

  /**
   * Get All Checkpoints
   */
  async getCheckpoints(databaseOrDb = DEFAULT_DB) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(`SELECT checkpoint_id, checkpoint FROM checkpoints ORDER BY checkpoint`);

      return rows;
    } finally {
      conn.release();
    }
  }

  /**
   * Update Checkpoint
   */
  async updateCheckpoint(databaseOrDb = DEFAULT_DB, id, checkpoint) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(`UPDATE checkpoints SET checkpoint = ? WHERE checkpoint_id = ?`, [
        checkpoint,
        id,
      ]);

      if (result.affectedRows === 0) {
        throw new Error("Checkpoint not found");
      }

      return true;
    } finally {
      conn.release();
    }
  }

  /**
   * Delete Checkpoint
   */
  async deleteCheckpoint(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(`DELETE FROM checkpoints WHERE checkpoint_id = ?`, [id]);

      if (result.affectedRows === 0) {
        throw new Error("Checkpoint not found");
      }

      return true;
    } finally {
      conn.release();
    }
  }
}

export default new CheckpointService();
