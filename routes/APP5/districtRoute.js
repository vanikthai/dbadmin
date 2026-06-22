/**
 * 📄 File: routes/APP5/districtRoute.js
 */

import { Router } from "express";
import {
  createDistrict,
  getDistrictsByProvince,
  updateDistrict,
  deleteDistrict
} from "../../models/APP5/districtService.js";

import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

const router = Router();

/**
 * ------------------------------------------------
 * GET /district?province_id=
 * ------------------------------------------------
 */
router.get("/district", programDatabaseMiddleware, async (req, res) => {

  const province_id = Number(req.query.province_id);

  try {

    if (!province_id) {
      return sendError(res, {
        status: 400,
        code: "PROVINCE_ID_REQUIRED",
        message: "province_id is required"
      });
    }

    const data = await getDistrictsByProvince(province_id);

    return sendSuccess(res, {
      code: "DISTRICT_LIST",
      message: "District list retrieved successfully",
      data
    });

  } catch (err) {

    return sendError(res, {
      status: 500,
      code: "DISTRICT_FETCH_FAILED",
      message: err.message
    });

  }

});


/**
 * ------------------------------------------------
 * POST /district
 * ------------------------------------------------
 */
router.post("/district", programDatabaseMiddleware, async (req, res) => {

  let { district, province_id } = req.body;

  province_id = Number(province_id);

  try {

    if (!district || typeof district !== "string" || !district.trim() || !province_id) {
      return sendError(res, {
        status: 400,
        code: "INVALID_INPUT",
        message: "district and valid province_id are required"
      });
    }

    const result = await createDistrict(district, province_id);

    notify(createNotifyEvent({
      type: "success",
      code: "APP5_DISTRICT_CREATED",
      message: `District created id=${result.id}`,
      data: result
    }));

    return sendSuccess(res, {
      code: "DISTRICT_CREATED",
      message: "District created successfully",
      data: result
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_DISTRICT_CREATE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 400,
      code: "DISTRICT_CREATE_FAILED",
      message: err.message
    });

  }

});


/**
 * ------------------------------------------------
 * PUT /district/:id
 * ------------------------------------------------
 */
router.put("/district/:id", programDatabaseMiddleware, async (req, res) => {

  const id = Number(req.params.id);
  const { district } = req.body;

  try {

    if (!id || !district || typeof district !== "string" || !district.trim()) {
      return sendError(res, {
        status: 400,
        code: "INVALID_INPUT",
        message: "valid id and district are required"
      });
    }

    await updateDistrict(id, district);

    notify(createNotifyEvent({
      type: "info",
      code: "APP5_DISTRICT_UPDATED",
      message: `District updated id=${id}`
    }));

    return sendSuccess(res, {
      code: "DISTRICT_UPDATED",
      message: "District updated successfully"
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_DISTRICT_UPDATE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 400,
      code: "DISTRICT_UPDATE_FAILED",
      message: err.message
    });

  }

});


/**
 * ------------------------------------------------
 * DELETE /district/:id
 * ------------------------------------------------
 */
router.delete("/district/:id", programDatabaseMiddleware, async (req, res) => {

  const id = Number(req.params.id);

  try {

    if (!id) {
      return sendError(res, {
        status: 400,
        code: "INVALID_ID",
        message: "valid id is required"
      });
    }

    await deleteDistrict(id);

    notify(createNotifyEvent({
      type: "warning",
      code: "APP5_DISTRICT_DELETED",
      message: `District deleted id=${id}`
    }));

    return sendSuccess(res, {
      code: "DISTRICT_DELETED",
      message: "District deleted successfully"
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_DISTRICT_DELETE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 400,
      code: "DISTRICT_DELETE_FAILED",
      message: err.message
    });

  }

});

export default router;