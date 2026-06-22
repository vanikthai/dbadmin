/**
 * 📄 File: routes/APP5/provinceRoute.js
 * Program: APP5
 */

import { Router } from "express";
import provinceService from "../../models/APP5/provinceService.js";

import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

const router = Router();

/**
 * ------------------------------------------------
 * GET /province
 * ------------------------------------------------
 */
router.get("/province", programDatabaseMiddleware, async (req, res) => {

  try {

    const data = await provinceService.getProvinces();

    return sendSuccess(res, {
      code: "PROVINCE_LIST",
      message: "Province list retrieved successfully",
      data
    });

  } catch (err) {

    return sendError(res, {
      status: 500,
      code: "PROVINCE_FETCH_FAILED",
      message: err.message
    });

  }

});


/**
 * ------------------------------------------------
 * POST /province
 * ------------------------------------------------
 */
router.post("/province", programDatabaseMiddleware, async (req, res) => {

  const { province } = req.body;

  try {

    if (!province) {
      return sendError(res, {
        status: 400,
        code: "INVALID_INPUT",
        message: "province is required"
      });
    }

    // ✅ แก้ตรงนี้
    const id = await provinceService.createProvince(undefined, province);

    notify(createNotifyEvent({
      type: "success",
      code: "APP5_PROVINCE_CREATED",
      message: `Province created id=${id}`,
      data: { province_id: id }
    }));

    return sendSuccess(res, {
      code: "PROVINCE_CREATED",
      message: "Province created successfully",
      data: { province_id: id }
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_PROVINCE_CREATE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 500,
      code: "PROVINCE_CREATE_FAILED",
      message: err.message
    });

  }

});


/**
 * ------------------------------------------------
 * PUT /province/:id
 * ------------------------------------------------
 */
router.put("/province/:id", programDatabaseMiddleware, async (req, res) => {

  const { id } = req.params;
  const { province } = req.body;

  try {

    if (!province) {
      return sendError(res, {
        status: 400,
        code: "INVALID_INPUT",
        message: "province is required"
      });
    }

    // ✅ แก้ตรงนี้
    await provinceService.updateProvince(undefined, id, province);

    notify(createNotifyEvent({
      type: "info",
      code: "APP5_PROVINCE_UPDATED",
      message: `Province updated id=${id}`
    }));

    return sendSuccess(res, {
      code: "PROVINCE_UPDATED",
      message: "Province updated successfully"
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_PROVINCE_UPDATE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 500,
      code: "PROVINCE_UPDATE_FAILED",
      message: err.message
    });

  }

});


/**
 * ------------------------------------------------
 * DELETE /province/:id
 * ------------------------------------------------
 */
router.delete("/province/:id", programDatabaseMiddleware, async (req, res) => {

  const { id } = req.params;

  try {

    // ✅ แก้ตรงนี้
    await provinceService.deleteProvince(undefined, id);

    notify(createNotifyEvent({
      type: "warning",
      code: "APP5_PROVINCE_DELETED",
      message: `Province deleted id=${id}`
    }));

    return sendSuccess(res, {
      code: "PROVINCE_DELETED",
      message: "Province deleted successfully"
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_PROVINCE_DELETE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 500,
      code: "PROVINCE_DELETE_FAILED",
      message: err.message
    });

  }

});

export default router;