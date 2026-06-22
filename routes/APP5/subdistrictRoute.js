/**
 * 📄 File: routes/APP5/subdistrictRoute.js
 */

import { Router } from "express";
import {
  createSubdistrict,
  getSubdistrictsByDistrict,
  updateSubdistrict,
  deleteSubdistrict
} from "../../models/APP5/subdistrictService.js";

import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

const router = Router();

/**
 * ------------------------------------------------
 * GET /subdistrict?district_id=
 * ------------------------------------------------
 */
router.get("/subdistrict", programDatabaseMiddleware, async (req, res) => {

  const district_id = Number(req.query.district_id);

  try {

    if (!district_id) {
      return sendError(res, {
        status: 400,
        code: "DISTRICT_ID_REQUIRED",
        message: "district_id is required"
      });
    }

    const data = await getSubdistrictsByDistrict(district_id);

    return sendSuccess(res, {
      code: "SUBDISTRICT_LIST",
      message: "Subdistrict list retrieved successfully",
      data
    });

  } catch (err) {

    return sendError(res, {
      status: 500,
      code: "SUBDISTRICT_FETCH_FAILED",
      message: err.message
    });

  }

});


/**
 * ------------------------------------------------
 * POST /subdistrict
 * ------------------------------------------------
 */
router.post("/subdistrict", programDatabaseMiddleware, async (req, res) => {

  let { subdistrict, district_id } = req.body;

  district_id = Number(district_id);

  try {

    if (!subdistrict || typeof subdistrict !== "string" || !subdistrict.trim() || !district_id) {
      return sendError(res, {
        status: 400,
        code: "INVALID_INPUT",
        message: "subdistrict and valid district_id are required"
      });
    }

    const result = await createSubdistrict(subdistrict, district_id);

    notify(createNotifyEvent({
      type: "success",
      code: "APP5_SUBDISTRICT_CREATED",
      message: `Subdistrict created id=${result.id}`,
      data: result
    }));

    return sendSuccess(res, {
      code: "SUBDISTRICT_CREATED",
      message: "Subdistrict created successfully",
      data: result
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_SUBDISTRICT_CREATE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 400,
      code: "SUBDISTRICT_CREATE_FAILED",
      message: err.message
    });

  }

});


/**
 * ------------------------------------------------
 * PUT /subdistrict/:id
 * ------------------------------------------------
 */
router.put("/subdistrict/:id", programDatabaseMiddleware, async (req, res) => {

  const id = Number(req.params.id);
  const { subdistrict } = req.body;

  try {

    if (!id || !subdistrict || typeof subdistrict !== "string" || !subdistrict.trim()) {
      return sendError(res, {
        status: 400,
        code: "INVALID_INPUT",
        message: "valid id and subdistrict are required"
      });
    }

    await updateSubdistrict(id, subdistrict);

    notify(createNotifyEvent({
      type: "info",
      code: "APP5_SUBDISTRICT_UPDATED",
      message: `Subdistrict updated id=${id}`
    }));

    return sendSuccess(res, {
      code: "SUBDISTRICT_UPDATED",
      message: "Subdistrict updated successfully"
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_SUBDISTRICT_UPDATE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 400,
      code: "SUBDISTRICT_UPDATE_FAILED",
      message: err.message
    });

  }

});


/**
 * ------------------------------------------------
 * DELETE /subdistrict/:id
 * ------------------------------------------------
 */
router.delete("/subdistrict/:id", programDatabaseMiddleware, async (req, res) => {

  const id = Number(req.params.id);

  try {

    if (!id) {
      return sendError(res, {
        status: 400,
        code: "INVALID_ID",
        message: "valid id is required"
      });
    }

    await deleteSubdistrict(id);

    notify(createNotifyEvent({
      type: "warning",
      code: "APP5_SUBDISTRICT_DELETED",
      message: `Subdistrict deleted id=${id}`
    }));

    return sendSuccess(res, {
      code: "SUBDISTRICT_DELETED",
      message: "Subdistrict deleted successfully"
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_SUBDISTRICT_DELETE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 400,
      code: "SUBDISTRICT_DELETE_FAILED",
      message: err.message
    });

  }

});

export default router;