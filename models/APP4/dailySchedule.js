import { getDB } from "../../config/database.js";
import { notify } from "../../core/notifier.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

class DailySchedule {
  async resolveConnection(databaseOrDb = DEFAULT_DB) {
    let conn;

    if (typeof databaseOrDb === "string") {
      if (!/^[a-zA-Z0-9_]+$/.test(databaseOrDb)) {
        throw new Error("Invalid database name");
      }

      const pool = getDB();
      conn = await pool.getConnection();
      await conn.query("USE ??", [databaseOrDb]);
    } else if (databaseOrDb?.getConnection) {
      conn = await databaseOrDb.getConnection();
    } else if (databaseOrDb?.query) {
      conn = databaseOrDb;
    } else {
      throw new Error("Invalid database connection");
    }

    return conn;
  }

  // SAFE JSON
  safeParse(value) {
    if (!value) return null;

    if (typeof value === "object") return value;

    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  // LIST
  async list(databaseOrDb = DEFAULT_DB, program) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(
        `
        SELECT *
        FROM daily_schedule
        WHERE program_code = ?
        ORDER BY schedule_date, schedule_time
        `,
        [program.program_code],
      );

      return rows.map((r) => ({
        ...r,
        chairpersons: this.safeParse(r.chairpersons),
        participants: this.safeParse(r.participants),
        responsible_departments: this.safeParse(r.responsible_departments),
        related_departments: this.safeParse(r.related_departments),
      }));
    } finally {
      if (conn.release) conn.release();
    }
  }

  // FIND BY ID
  async findById(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [rows] = await conn.query(`SELECT * FROM daily_schedule WHERE daily_id = ?`, [id]);

      if (!rows.length) return null;

      const r = rows[0];

      return {
        ...r,
        chairpersons: this.safeParse(r.chairpersons),
        participants: this.safeParse(r.participants),
        responsible_departments: this.safeParse(r.responsible_departments),
        related_departments: this.safeParse(r.related_departments),
      };
    } finally {
      if (conn.release) conn.release();
    }
  }

  // ADD
  async addNew(databaseOrDb = DEFAULT_DB, data, program) {
    if (!data.id_unit) {
      throw new Error("id_unit is required");
    }

    const conn = await this.resolveConnection(databaseOrDb);

    try {
      // ใช้ค่า DATE ตรง ๆ
      const scheduleDate = data.schedule_date || null;

      const [result] = await conn.query(
        `
      INSERT INTO daily_schedule
      (
        id_unit,
        schedule_date,
        schedule_time,
        move_time,
        activity,
        chairpersons,
        participants,
        location,
        location_lat,
        location_lng,
        google_map_url,
        dress_code,
        responsible_departments,
        related_departments,
        remark,
        status,
        program_code
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          data.id_unit,
          scheduleDate,
          data.schedule_time,
          data.move_time,
          data.activity,
          data.chairpersons ? JSON.stringify(data.chairpersons) : null,
          data.participants ? JSON.stringify(data.participants) : null,
          data.location || null,
          data.location_lat || null,
          data.location_lng || null,
          data.google_map_url || null,
          data.dress_code || null,
          data.responsible_departments ? JSON.stringify(data.responsible_departments) : null,
          data.related_departments ? JSON.stringify(data.related_departments) : null,
          data.remark || null,
          data.status || "pending",
          program.program_code,
        ],
      );

      return result.insertId;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // UPDATE (ไม่แก้ id_unit)
  async update(databaseOrDb = DEFAULT_DB, id, data) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      const [result] = await conn.query(
        `
        UPDATE daily_schedule
        SET
          schedule_date = ?,
          schedule_time = ?,
          move_time = ?,
          activity = ?,
          chairpersons = ?,
          participants = ?,
          location = ?,
          location_lat = ?,
          location_lng = ?,
          google_map_url = ?,
          dress_code = ?,
          responsible_departments = ?,
          related_departments = ?,
          remark = ?
        WHERE daily_id = ?
        `,
        [
          data.schedule_date,
          data.schedule_time,
          data.move_time,
          data.activity,
          data.chairpersons ? JSON.stringify(data.chairpersons) : null,
          data.participants ? JSON.stringify(data.participants) : null,
          data.location || null,
          data.location_lat || null,
          data.location_lng || null,
          data.google_map_url || null,
          data.dress_code || null,
          data.responsible_departments ? JSON.stringify(data.responsible_departments) : null,
          data.related_departments ? JSON.stringify(data.related_departments) : null,
          data.remark || null,
          id,
        ],
      );

      if (!result.affectedRows) return false;

      notify({
        type: "success",
        code: "APP4_SCHEDULE_UPDATED",
        message: `Schedule updated id=${id}`,
        data: { daily_id: id },
        target: "all",
      });

      return true;
    } finally {
      if (conn.release) conn.release();
    }
  }
  // UPDATE STATUS
  async updateStatus(databaseOrDb = DEFAULT_DB, id, payload) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      // ✅ รองรับทั้งแบบเก่า (string) และแบบใหม่ (object)
      const status = typeof payload === "string" ? payload : payload?.status;

      const sender = typeof payload === "object" ? payload?.sender : null;

      if (!status) {
        await conn.rollback();
        return false;
      }

      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET 
        status = ?,
        sender = ?
      WHERE daily_id = ?
      `,
        [
          status || "pending",
          sender ? JSON.stringify(sender) : null, // ✅ สำคัญ
          id,
        ],
      );

      if (!result.affectedRows) {
        await conn.rollback();
        return false;
      }

      /**
       * sync report table (เหมือนเดิม ไม่แตะ)
       */
      await conn.query(
        `
      UPDATE responsible_departments_report
      SET status = ?
      WHERE daily_id = ?
      `,
        [status || "pending", id],
      );

      await conn.commit();

      notify({
        type: "success",
        code: "APP4_SCHEDULE_STATUS_UPDATED",
        message: `Schedule status updated id=${id}`,
        data: { daily_id: id, status, sender },
        target: "all",
      });

      return true;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // DELETE
  async delete(databaseOrDb = DEFAULT_DB, id) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      /**
       * delete report data first
       */
      await conn.query(
        `
      DELETE FROM responsible_departments_report
      WHERE daily_id = ?
      `,
        [id],
      );

      /**
       * delete schedule
       */
      const [result] = await conn.query(
        `
      DELETE FROM daily_schedule
      WHERE daily_id = ?
      `,
        [id],
      );

      if (!result.affectedRows) {
        await conn.rollback();
        return false;
      }

      await conn.commit();

      notify({
        type: "warning",
        code: "APP4_SCHEDULE_DELETED",
        message: `Schedule deleted id=${id}`,
        data: { daily_id: id },
        target: "all",
      });

      return true;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // PAGE1 UPDATE SCHEDULE
  async page1(databaseOrDb = DEFAULT_DB, id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      let { schedule_date, schedule_time, move_time, sender } = status || {};

      // ✅ ใช้ pattern เดียวกับ page3
      if (sender) {
        sender = typeof sender === "string" ? sender : JSON.stringify(sender);
      } else {
        sender = null;
      }

      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET
        schedule_date = ?,
        schedule_time = ?,
        move_time = ?,
        sender = ?
      WHERE daily_id = ?
      `,
        [schedule_date || null, schedule_time || null, move_time || null, sender, id],
      );

      if (!result.affectedRows) {
        await conn.rollback();
        return false;
      }

      /**
       * sync report table
       */
      if (schedule_date) {
        await conn.query(
          `
        UPDATE responsible_departments_report
        SET schedule_date = ?
        WHERE daily_id = ?
        `,
          [schedule_date, id],
        );
      }

      await conn.commit();

      notify({
        type: "success",
        code: "APP4_PAGE1_UPDATED",
        message: `Page1 schedule updated id=${id}`,
        data: {
          daily_id: id,
          schedule_date,
          schedule_time,
          move_time,
          sender,
        },
        target: "all",
      });

      return true;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // PAGE2 UPDATE ACTIVITY
  async page2(databaseOrDb = DEFAULT_DB, id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      let { activity, sender } = status || {};

      // ✅ pattern เดียวกับ page3
      if (sender) {
        sender = typeof sender === "string" ? sender : JSON.stringify(sender);
      } else {
        sender = null;
      }

      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET
        activity = ?,
        sender = ?
      WHERE daily_id = ?
      `,
        [activity, sender, id],
      );

      if (!result.affectedRows) return false;

      notify({
        type: "success",
        code: "APP4_PAGE2_UPDATED",
        message: `Page2 activity updated id=${id}`,
        data: {
          daily_id: id,
          activity,
          sender,
        },
        target: "all",
      });

      return true;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // PAGE3 UPDATE PARTICIPANTS
  async page3(databaseOrDb = DEFAULT_DB, id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      let { participants, sender } = status || {};

      if (participants) {
        participants = typeof participants === "string" ? participants : JSON.stringify(participants);
      } else {
        participants = null;
      }

      // ✅ เพิ่ม sender (pattern เดียวกัน)
      if (sender) {
        sender = typeof sender === "string" ? sender : JSON.stringify(sender);
      } else {
        sender = null;
      }

      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET
        participants = ?,
        sender = ?
      WHERE daily_id = ?
      `,
        [participants, sender, id],
      );

      if (!result.affectedRows) return false;

      notify({
        type: "success",
        code: "APP4_PAGE3_UPDATED",
        message: `Page3 participants updated id=${id}`,
        data: {
          daily_id: id,
          participants,
          sender,
        },
        target: "all",
      });

      return true;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // PAGE4 UPDATE CHAIRPERSONS
  async page4(databaseOrDb = DEFAULT_DB, id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      let { chairpersons, sender } = status || {};

      // ensure JSON format like addNew
      if (chairpersons) {
        chairpersons = typeof chairpersons === "string" ? chairpersons : JSON.stringify(chairpersons);
      } else {
        chairpersons = null;
      }

      // ✅ เพิ่ม sender (pattern เดียวกัน)
      if (sender) {
        sender = typeof sender === "string" ? sender : JSON.stringify(sender);
      } else {
        sender = null;
      }

      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET
        chairpersons = ?,
        sender = ?
      WHERE daily_id = ?
      `,
        [chairpersons, sender, id],
      );

      if (!result.affectedRows) return false;

      notify({
        type: "success",
        code: "APP4_PAGE4_UPDATED",
        message: `Page4 chairpersons updated id=${id}`,
        data: {
          daily_id: id,
          chairpersons,
          sender,
        },
        target: "all",
      });

      return true;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // PAGE5 UPDATE LOCATION
  async page5(databaseOrDb = DEFAULT_DB, id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      if (!id) {
        console.error("PAGE5 ERROR: daily_id missing");
        return false;
      }

      let { location = "", location_lat = null, location_lng = null, google_map_url = "", sender } = status || {};

      // ✅ เพิ่ม sender (pattern เดียวกัน)
      if (sender) {
        sender = typeof sender === "string" ? sender : JSON.stringify(sender);
      } else {
        sender = null;
      }

      console.log("PAGE5 UPDATE DATA:", {
        id,
        location,
        location_lat,
        location_lng,
        google_map_url,
        sender,
      });

      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET
        location = ?,
        location_lat = ?,
        location_lng = ?,
        google_map_url = ?,
        sender = ?
      WHERE daily_id = ?
      `,
        [location ?? "", location_lat ?? null, location_lng ?? null, google_map_url ?? "", sender, id],
      );

      console.log("PAGE5 UPDATE RESULT:", result);

      if (!result.affectedRows) {
        console.warn("PAGE5 WARNING: no rows updated (daily_id may not exist)", id);
        return false;
      }

      notify({
        type: "success",
        code: "APP4_PAGE5_LOCATION_UPDATED",
        message: `Page5 location updated id=${id}`,
        data: {
          daily_id: id,
          location,
          location_lat,
          location_lng,
          google_map_url,
          sender,
        },
        target: "all",
      });

      return true;
    } catch (err) {
      console.error("PAGE5 UPDATE ERROR:", err);
      return false;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // PAGE6 UPDATE DRESS CODE
  async page6(databaseOrDb = DEFAULT_DB, id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      let { dress_code, sender } = status || {};

      // ✅ pattern เดียวกับ page อื่น
      if (sender) {
        sender = typeof sender === "string" ? sender : JSON.stringify(sender);
      } else {
        sender = null;
      }

      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET
        dress_code = ?,
        sender = ?
      WHERE daily_id = ?
      `,
        [dress_code, sender, id],
      );

      if (!result.affectedRows) return false;

      notify({
        type: "success",
        code: "APP4_PAGE6_UPDATED",
        message: `Page6 dress code updated id=${id}`,
        data: {
          daily_id: id,
          dress_code,
          sender,
        },
        target: "all",
      });

      return true;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // PAGE7 UPDATE RESPONSIBLE DEPARTMENTS
  async page7(databaseOrDb = DEFAULT_DB, id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      let { responsible_departments, sender } = status || {};

      // ensure JSON format like addNew
      if (responsible_departments) {
        responsible_departments =
          typeof responsible_departments === "string"
            ? responsible_departments
            : JSON.stringify(responsible_departments);
      } else {
        responsible_departments = null;
      }

      // ✅ เพิ่ม sender (pattern เดียวกัน)
      if (sender) {
        sender = typeof sender === "string" ? sender : JSON.stringify(sender);
      } else {
        sender = null;
      }

      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET
        responsible_departments = ?,
        sender = ?
      WHERE daily_id = ?
      `,
        [responsible_departments, sender, id],
      );

      if (!result.affectedRows) return false;

      notify({
        type: "success",
        code: "APP4_PAGE7_UPDATED",
        message: `Page7 responsible departments updated id=${id}`,
        data: {
          daily_id: id,
          responsible_departments,
          sender,
        },
        target: "all",
      });

      return true;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // PAGE8 UPDATE RELATED DEPARTMENTS
  async page8(databaseOrDb = DEFAULT_DB, id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      let { related_departments, program_code, sender } = status || {};

      let unitIds = [];

      /**
       * normalize JSON → id array
       */
      if (related_departments) {
        let json;

        try {
          json = typeof related_departments === "string" ? JSON.parse(related_departments) : related_departments;
        } catch {
          json = [];
        }

        if (Array.isArray(json)) {
          unitIds = json.map((v) => (typeof v === "object" ? Number(v.id) : Number(v))).filter(Boolean);

          // remove duplicates
          unitIds = [...new Set(unitIds)];
        }

        related_departments = JSON.stringify(json);
      } else {
        related_departments = null;
      }

      /**
       * ✅ เพิ่ม sender (pattern เดียวกัน)
       */
      if (sender) {
        sender = typeof sender === "string" ? sender : JSON.stringify(sender);
      } else {
        sender = null;
      }

      /**
       * update main table
       */
      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET related_departments = ?,
          sender = ?
      WHERE daily_id = ?
      `,
        [related_departments, sender, id],
      );

      if (!result.affectedRows) {
        await conn.rollback();
        return false;
      }

      /**
       * delete old report rows (เฉพาะ program)
       */
      await conn.query(
        `
      DELETE FROM responsible_departments_report
      WHERE daily_id = ?
      AND program_code = ?
      `,
        [id, program_code],
      );

      /**
       * insert new report rows
       */
      if (unitIds.length > 0) {
        const [[schedule]] = await conn.query(
          `
        SELECT schedule_date
        FROM daily_schedule
        WHERE daily_id = ?
        `,
          [id],
        );

        const values = unitIds.map((unitId) => [id, unitId, schedule.schedule_date, program_code, Date.now()]);

        await conn.query(
          `
        INSERT INTO responsible_departments_report
        (daily_id, id_unit, schedule_date, program_code, created_at)
        VALUES ?
        `,
          [values],
        );
      }

      await conn.commit();

      notify({
        type: "success",
        code: "APP4_PAGE8_UPDATED",
        message: `Page8 related departments updated id=${id}`,
        data: {
          daily_id: id,
          program_code,
          related_departments,
          sender,
        },
        target: "all",
      });

      return true;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // PAGE9 UPDATE REMARK
  async page9(databaseOrDb = DEFAULT_DB, id, status) {
    const conn = await this.resolveConnection(databaseOrDb);

    try {
      let { remark, sender } = status || {};

      // ✅ pattern เดียวกับ page อื่น
      if (sender) {
        sender = typeof sender === "string" ? sender : JSON.stringify(sender);
      } else {
        sender = null;
      }

      const [result] = await conn.query(
        `
      UPDATE daily_schedule
      SET
        remark = ?,
        sender = ?
      WHERE daily_id = ?
      `,
        [remark, sender, id],
      );

      if (!result.affectedRows) return false;

      notify({
        type: "success",
        code: "APP4_PAGE9_UPDATED",
        message: `Page9 remark updated id=${id}`,
        data: {
          daily_id: id,
          remark,
          sender,
        },
        target: "all",
      });

      return true;
    } finally {
      if (conn.release) conn.release();
    }
  }

  // COPY SCHEDULE
  async copy(databaseOrDb = DEFAULT_DB, id) {
    if (!id) {
      throw new Error("Invalid daily_id");
    }

    const conn = await this.resolveConnection(databaseOrDb);

    try {
      await conn.beginTransaction();

      /* =========================
       CHECK SOURCE
    ========================= */

      const [rows] = await conn.query("SELECT * FROM daily_schedule WHERE daily_id = ? LIMIT 1", [id]);

      if (!rows.length) {
        throw new Error("Schedule not found");
      }

      /* =========================
       COPY RECORD
    ========================= */

      const [result] = await conn.query(
        `
      INSERT INTO daily_schedule (
        id_unit,
        schedule_date,
        schedule_time,
        move_time,
        activity,
        chairpersons,
        participants,
        location,
        location_lat,
        location_lng,
        google_map_url,
        dress_code,
        responsible_departments,
        remark,
        status,
        program_code
      )
      SELECT
        id_unit,
        schedule_date,
        schedule_time,
        move_time,
        activity,
        chairpersons,
        participants,
        location,
        location_lat,
        location_lng,
        google_map_url,
        dress_code,
        responsible_departments,
        remark,
        status,
        program_code
      FROM daily_schedule
      WHERE daily_id = ?
    `,
        [id],
      );

      const newId = result.insertId;

      await conn.commit();

      /* =========================
       NOTIFY
    ========================= */

      try {
        notify({
          type: "success",
          code: "APP4_SCHEDULE_COPIED",
          message: `Schedule copied from id=${id} to id=${newId}`,
          data: {
            source_id: id,
            new_daily_id: newId,
          },
          target: "all",
        });
      } catch (e) {
        console.warn("Notify failed:", e.message);
      }

      return {
        new_daily_id: newId,
        id_unit: rows[0].id_unit,
      };
    } catch (err) {
      if (conn.rollback) {
        await conn.rollback();
      }

      console.error("COPY SCHEDULE ERROR:", err);

      throw err;
    } finally {
      if (conn.release) {
        conn.release();
      }
    }
  }
}

export default new DailySchedule();
