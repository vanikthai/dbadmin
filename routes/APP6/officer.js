// 📄 File: routes/APP6/officer.js

import { Router } from "express";
import officer from "../../models/APP6/officer.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP6;

const router = Router();

/**
 * 📋 LIST
 * GET /officer/:unit_id
 */
router.get("/officer/:unit_id", programDatabaseMiddleware, async (req, res) => {
  const unit_id = Number(req.params.unit_id);

  try {
    const databaseName = DEFAULT_DB;

    const data = await officer.list(databaseName, unit_id, req.program);

    return sendSuccess(res, {
      code: "OFFICER_LIST",
      message: "Officer list retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "OFFICER_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY ID
 * GET /officer/detail/:id
 */
router.get("/officer/detail/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    const data = await officer.findById(databaseName, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "OFFICER_NOT_FOUND",
        message: "Officer not found",
      });
    }

    return sendSuccess(res, {
      code: "OFFICER_FOUND",
      message: "Officer retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "OFFICER_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY NAME
 * GET /officer/search/:unit_id/:name
 */
router.get("/officer/search/:unit_id/:name", programDatabaseMiddleware, async (req, res) => {
  const unit_id = Number(req.params.unit_id);
  const name = req.params.name;

  try {
    const databaseName = DEFAULT_DB;

    const data = await officer.findByName(databaseName, unit_id, name);

    return sendSuccess(res, {
      code: "OFFICER_SEARCH_RESULT",
      message: "Search completed",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "OFFICER_SEARCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ ADD NEW
 * POST /officer
 */
router.post("/officer", programDatabaseMiddleware, async (req, res) => {
  const { unit_id, officer: officerName, description } = req.body;

  if (!unit_id || !officerName) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "unit_id and officer required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const exists = await officer.findByUnitAndName(databaseName, unit_id, officerName);

    if (exists) {
      return sendError(res, {
        status: 409,
        code: "OFFICER_ALREADY_EXISTS",
        message: "Officer already exists in this unit",
      });
    }

    const id = await officer.addNew(
      databaseName,
      {
        unit_id,
        officer: officerName,
        description,
      },
      req.program,
    );

    return sendSuccess(res, {
      code: "OFFICER_CREATED",
      message: "Officer created successfully",
      data: { officer_id: id },

      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "OFFICER_CREATED",
          message: `Officer created id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "OFFICER_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE
 * PUT /officer/:id
 */
router.put("/officer/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const { unit_id, officer: officerName, description } = req.body;

  if (!unit_id || !officerName) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "unit_id and officer required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await officer.update(databaseName, id, {
      unit_id,
      officer: officerName,
      description,
    });

    return sendSuccess(res, {
      code: "OFFICER_UPDATED",
      message: "Officer updated successfully",

      events: [
        createNotifyEvent({
          type: "success",
          code: "OFFICER_UPDATED",
          message: `Officer updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "OFFICER_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /officer/:id
 */
router.delete("/officer/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    await officer.delete(databaseName, id);

    return sendSuccess(res, {
      code: "OFFICER_DELETED",
      message: "Officer deleted successfully",

      events: [
        createNotifyEvent({
          type: "error",
          code: "OFFICER_DELETED",
          message: `Officer deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "OFFICER_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
