
//services/ScheduleTimeline.js


import { getDB } from "../config/database.js";

class ScheduleTimeline {

  async refresh(databaseName, date) {

    const pool = getDB();
    const conn = await pool.getConnection();

    try {

      await conn.query("USE ??",[databaseName]);

      const [rows] = await conn.query(`
        SELECT *
        FROM daily_schedule
        WHERE schedule_date = ?
        ORDER BY schedule_time ASC
      `,[date]);

      console.log("Timeline refreshed:", rows.length);

      return rows;

    } finally {

      conn.release();

    }

  }

}

export default new ScheduleTimeline();