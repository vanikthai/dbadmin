import express from "express";
import {
  createDatabase,
  dropDatabase,
  showDatabases
} from "../services/databaseAdminService.js";

import { notify } from "../core/notifier.js";

const router = express.Router();

/**
 * ===============================
 * ADMIN PANEL
 * ===============================
 */

/**
 * GET /admin/databases
 */
router.get("/databases", async (req, res) => {

  try {

    const databases = await showDatabases();

    return res.render("create_db", {
      title: "Database Manager",
      databases
    });

  } catch (error) {

    console.error(error);
    return res.status(500).send(error.message);

  }

});


/**
 * POST /admin/create-db
 */
router.post("/create-db", async (req, res) => {

  try {

    const name = req.body?.name?.trim();

    if (!name) {
      return res.status(400).send("Database name is required");
    }

    await createDatabase(name);

    notify({
      type: "success",
      code: "DB_CREATED",
      message: `Database '${name}' created successfully`,
      data: { dbName: name },
      target: "role",
      role: "admin"
    });

    return res.redirect("/admin/databases");

  } catch (error) {

    console.error(error);
    return res.status(400).send(error.message);

  }

});


/**
 * POST /admin/drop-db
 */
router.post("/drop-db", async (req, res) => {

  try {

    const name = req.body?.name?.trim();

    if (!name) {
      return res.status(400).send("Database name is required");
    }

    await dropDatabase(name);

    notify({
      type: "warning",
      code: "DB_DROPPED",
      message: `Database '${name}' was deleted`,
      data: { dbName: name },
      target: "role",
      role: "admin"
    });

    return res.redirect("/admin/databases");

  } catch (error) {

    console.error(error);
    return res.status(400).send(error.message);

  }

});


/**
 * ===============================
 * API ROUTES
 * ===============================
 */


/**
 * GET /admin/api/databases
 * Return database list (JSON)
 */
router.get(
  "/api/databases",
  async (req,res)=>{

    try{

      const databases = await showDatabases();

      return res.json({
        success:true,
        data:databases
      });

    }catch(err){

      console.error(err);

      return res.status(500).json({
        success:false,
        message:err.message
      });

    }

  }
);


/**
 * POST /admin/api/databases
 * Create database via API
 */
router.post(
  "/api/databases",
  async (req,res)=>{

    try{

      const name = req.body?.name?.trim();

      if(!name){

        return res.status(400).json({
          success:false,
          message:"Database name required"
        });

      }

      await createDatabase(name);

      return res.json({
        success:true,
        message:"Database created"
      });

    }catch(err){

      console.error(err);

      return res.status(500).json({
        success:false,
        message:err.message
      });

    }

  }
);


/**
 * DELETE /admin/api/databases
 * Delete database via API
 */
router.delete(
  "/api/databases",
  async (req,res)=>{

    try{

      const name = req.body?.name?.trim();

      if(!name){

        return res.status(400).json({
          success:false,
          message:"Database name required"
        });

      }

      await dropDatabase(name);

      return res.json({
        success:true,
        message:"Database deleted"
      });

    }catch(err){

      console.error(err);

      return res.status(500).json({
        success:false,
        message:err.message
      });

    }

  }
);


export default router;