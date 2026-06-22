/**
 * 📄 File: models/APP5/provinceService.js
 * Program: APP5
 */

import { getDB } from "../../config/database.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP5;

class ProvinceService {
  /**
   * Resolve DB connection (เหมือน Unit)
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
   * Create Province
   */
  async createProvince(databaseOrDb = DEFAULT_DB, province) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [res] = await conn.query(`INSERT INTO provinces (province) VALUES (?)`, [province]);

      return res.insertId;
    } finally {
      conn.release();
    }
  }

  /**
   * Get All Provinces
   */
  async getProvinces(databaseOrDb = DEFAULT_DB) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(`SELECT province_id, province FROM provinces ORDER BY province`);

      return rows;
    } finally {
      conn.release();
    }
  }

  /**
   * Update Province
   */
  async updateProvince(databaseOrDb = DEFAULT_DB, id, province) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(`UPDATE provinces SET province = ? WHERE province_id = ?`, [province, id]);

      if (result.affectedRows === 0) {
        throw new Error("Province not found");
      }

      return true;
    } finally {
      conn.release();
    }
  }

  /**
   * Delete Province
   */
  async deleteProvince(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(`DELETE FROM provinces WHERE province_id = ?`, [id]);

      if (result.affectedRows === 0) {
        throw new Error("Province not found");
      }

      return true;
    } finally {
      conn.release();
    }
  }
}

export default new ProvinceService();
