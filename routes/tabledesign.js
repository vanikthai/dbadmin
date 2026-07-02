/**
 * ============================================================
 * File: routes/tabledesign.js
 * ============================================================
 */

import express from "express";

import {
  showDatabases,
  showTables,
  dropTable,
  showRecords,
  deleteRecords,
  showTableStructure,
  deleteEachRecord,
} from "../services/databaseAdminService.js";

import { initTables } from "../database/schema/JS5_DBADMIN/inittables.js";
import { notify } from "../core/notifier.js";
import { bootstrap } from "../core/bootstrap.js";

const router = express.Router();

/**
 * ============================================================
 * Validate database name
 * ============================================================
 */
function validateDbName(dbName) {
  return /^[a-zA-Z0-9_]+$/.test(dbName);
}

/**
 * ============================================================
 * System Bootstrap
 * POST /tabledesign/bootstrap
 * ============================================================
 */

let bootstrapRunning = false;

router.post("/bootstrap", async (req, res) => {
  if (bootstrapRunning) {
    return res.send("Bootstrap already running");
  }

  try {
    bootstrapRunning = true;

    await bootstrap();

    notify({
      type: "success",
      code: "SYSTEM_BOOTSTRAP_SUCCESS",
      message: "System bootstrap executed successfully",
      target: "admin",
    });

    res.redirect("/tabledesign");
  } catch (error) {
    console.error(error);

    notify({
      type: "error",
      code: "SYSTEM_BOOTSTRAP_FAILED",
      message: error.message,
      target: "all",
    });

    res.status(500).send(error.message);
  } finally {
    bootstrapRunning = false;
  }
});

/**
 * ============================================================
 * Show Database List
 * GET /tabledesign
 * ============================================================
 */
router.get("/", async (req, res) => {
  try {
    const databases = await showDatabases();

    res.render("tabledesign", {
      title: "Table Designer",
      databases,
      database: null,
      tables: [],
    });
  } catch (error) {
    console.error(error);

    notify({
      type: "error",
      code: "TABLEDESIGN_LOAD_FAILED",
      message: error.message,
      target: "all",
    });

    res.status(500).send(error.message);
  }
});

/**
 * ============================================================
 * Show Tables in Database
 * GET /tabledesign/:dbname
 * ============================================================
 */
router.get("/:dbname", async (req, res) => {
  const dbName = req.params.dbname;

  if (!validateDbName(dbName)) {
    return res.status(400).send("Invalid database name");
  }

  try {
    const databases = await showDatabases();
    const tables = await showTables(dbName);

    if (tables.length === 0) {
      notify({
        type: "info",
        code: "NO_TABLES_FOUND",
        message: `No tables found in ${dbName}. Please initialize tables.`,
        data: { database: dbName },
        target: "all",
      });
    }

    res.render("tabledesign", {
      title: `Tables: ${dbName}`,
      databases,
      database: dbName,
      tables,
    });
  } catch (error) {
    console.error(error);

    notify({
      type: "error",
      code: "TABLEDESIGN_ERROR",
      message: error.message,
      target: "all",
    });

    res.status(500).send(error.message);
  }
});

/**
 * ============================================================
 * Init Tables
 * ============================================================
 */
router.post("/:dbname/init", async (req, res) => {
  const dbName = req.params.dbname;

  if (!validateDbName(dbName)) {
    return res.status(400).send("Invalid database name");
  }

  try {
    await initTables(dbName);

    notify({
      type: "success",
      code: "TABLES_INITIALIZED",
      message: `All tables initialized for ${dbName}`,
      data: { database: dbName },
      target: "all",
    });

    res.redirect(`/tabledesign/${dbName}`);
  } catch (error) {
    console.error(error);

    notify({
      type: "error",
      code: "INIT_TABLES_FAILED",
      message: error.message,
      target: "all",
    });

    res.status(500).send(error.message);
  }
});

/**
 * ============================================================
 * Drop Table
 * ============================================================
 */
router.post("/:dbname/drop", async (req, res) => {
  const dbName = req.params.dbname;
  const { table } = req.body;

  if (!validateDbName(dbName)) {
    return res.status(400).send("Invalid database name");
  }

  if (!table) {
    return res.status(400).json({
      success: false,
      message: "Table name required",
    });
  }

  const protectedTables = ["users", "unit", "program_registry"];

  if (protectedTables.includes(table)) {
    return res.status(403).json({
      success: false,
      message: "This table is protected",
    });
  }

  try {
    await dropTable(dbName, table);

    notify({
      type: "warning",
      code: "TABLE_DROPPED",
      message: `Table ${table} dropped from ${dbName}`,
      data: { database: dbName, table },
      target: "all",
    });

    res.redirect(`/tabledesign/${dbName}`);
  } catch (error) {
    console.error(error);

    notify({
      type: "error",
      code: "DROP_TABLE_FAILED",
      message: error.message,
      target: "all",
    });

    res.status(500).send(error.message);
  }
});

/**
 * ============================================================
 * Show Table Structure
 * GET /tabledesign/:dbname/:table/structure
 * ============================================================
 */
router.get("/:dbname/:table/structure", async (req, res) => {
  const dbName = req.params.dbname;
  const tableName = req.params.table;

  if (!validateDbName(dbName)) {
    return res.status(400).send("Invalid database name");
  }

  if (!validateDbName(tableName)) {
    return res.status(400).send("Invalid table name");
  }

  try {
    const databases = await showDatabases();
    const tables = await showTables(dbName);
    const structure = await showTableStructure(dbName, tableName);

    res.render("tablestructure", {
      title: `Structure: ${tableName}`,
      databases,
      database: dbName,
      tables,
      table: tableName,
      structure,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error.message);
  }
});

/**
 * ============================================================
 * Show Records in Table
 * ============================================================
 */
router.get("/:dbname/:table/records", async (req, res) => {
  const dbName = req.params.dbname;
  const tableName = req.params.table;

  if (!validateDbName(dbName)) {
    return res.status(400).send("Invalid database name");
  }

  if (!validateDbName(tableName)) {
    return res.status(400).send("Invalid table name");
  }

  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const databases = await showDatabases();
    const tables = await showTables(dbName);

    const result = await showRecords(dbName, tableName, page);

    res.render("tablerecords", {
      title: `Records: ${tableName}`,
      databases,
      database: dbName,
      tables,
      table: tableName,

      records: result.records,

      page: result.page,
      totalPages: result.totalPages,
      totalRecords: result.totalRecords,
      pageSize: result.pageSize,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send(error.message);
  }
});

/**
 * ============================================================
 * Delete One Record
 * ============================================================
 */
router.post("/:dbname/:table/delete-record/:id", async (req, res) => {
  const dbName = req.params.dbname;
  const tableName = req.params.table;
  const id = req.params.id;

  if (!validateDbName(dbName)) {
    return res.status(400).send("Invalid database name");
  }

  if (!validateDbName(tableName)) {
    return res.status(400).send("Invalid table name");
  }

  try {
    await deleteEachRecord(dbName, tableName, id);

    notify({
      type: "warning",
      code: "TABLE_RECORD_DELETED",
      message: `Record ${id} deleted from ${tableName}`,
      data: {
        database: dbName,
        table: tableName,
        id,
      },
      target: "admin",
    });

    const page = Number(req.query.page) || 1;

    res.redirect(`/tabledesign/${dbName}/${tableName}/records?page=${page}`);
  } catch (error) {
    console.error(error);
    res.status(500).send(error.message);
  }
});

/**
 * ============================================================
 * Delete All Records
 * ============================================================
 */
router.post("/:dbname/:table/delete-records", async (req, res) => {
  const dbName = req.params.dbname;
  const tableName = req.params.table;

  if (!validateDbName(dbName)) {
    return res.status(400).send("Invalid database name");
  }

  if (!validateDbName(tableName)) {
    return res.status(400).send("Invalid table name");
  }

  try {
    const result = await deleteRecords(dbName, tableName);

    notify({
      type: "warning",
      code: "TABLE_RECORDS_DELETED",
      message: `All records deleted from ${tableName}`,
      data: {
        database: dbName,
        table: tableName,
        affectedRows: result.affectedRows,
      },
      target: "admin",
    });

    res.redirect(`/tabledesign/${dbName}/${tableName}/records?page=1`);
  } catch (error) {
    console.error(error);
    res.status(500).send(error.message);
  }
});

export default router;
