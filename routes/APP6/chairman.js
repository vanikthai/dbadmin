// 📄 File: routes/APP6/chairman.js

import { Router } from "express";
import chairman from "../../models/APP6/chairman.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP6;

const router = Router();

/**
 * 📋 LIST
 * GET /chairman/:unit_id
 */
router.get("/chairman/:unit_id", programDatabaseMiddleware, async (req, res) => {
  const unit_id = Number(req.params.unit_id);

  try {
    const databaseName = DEFAULT_DB;

    const data = await chairman.list(databaseName, unit_id, req.program);

    return sendSuccess(res, {
      code: "CHAIRMAN_LIST",
      message: "Chairman list retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRMAN_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY ID
 * GET /chairman/detail/:id
 */
router.get("/chairman/detail/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    const data = await chairman.findById(databaseName, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "CHAIRMAN_NOT_FOUND",
        message: "Chairman not found",
      });
    }

    return sendSuccess(res, {
      code: "CHAIRMAN_FOUND",
      message: "Chairman retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRMAN_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY NAME
 * GET /chairman/search/:unit_id/:name
 */
router.get("/chairman/search/:unit_id/:name", programDatabaseMiddleware, async (req, res) => {
  const unit_id = Number(req.params.unit_id);
  const name = req.params.name;

  try {
    const databaseName = DEFAULT_DB;

    const data = await chairman.findByName(databaseName, unit_id, name);

    return sendSuccess(res, {
      code: "CHAIRMAN_SEARCH_RESULT",
      message: "Search completed",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRMAN_SEARCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ ADD NEW
 * POST /chairman
 */
router.post("/chairman", programDatabaseMiddleware, async (req, res) => {
  const { unit_id, chairman: chairmanName, description } = req.body;

  if (!unit_id || !chairmanName) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "unit_id and chairman required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const exists = await chairman.findByUnitAndName(databaseName, unit_id, chairmanName);

    if (exists) {
      return sendError(res, {
        status: 409,
        code: "CHAIRMAN_ALREADY_EXISTS",
        message: "Chairman already exists in this unit",
      });
    }

    const id = await chairman.addNew(
      databaseName,
      {
        unit_id,
        chairman: chairmanName,
        description,
      },
      req.program,
    );

    return sendSuccess(res, {
      code: "CHAIRMAN_CREATED",
      message: "Chairman created successfully",
      data: { chairman_id: id },

      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "CHAIRMAN_CREATED",
          message: `Chairman created id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRMAN_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE
 * PUT /chairman/:id
 */
router.put("/chairman/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const { unit_id, chairman: chairmanName, description } = req.body;

  if (!unit_id || !chairmanName) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "unit_id and chairman required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await chairman.update(databaseName, id, {
      unit_id,
      chairman: chairmanName,
      description,
    });

    return sendSuccess(res, {
      code: "CHAIRMAN_UPDATED",
      message: "Chairman updated successfully",

      events: [
        createNotifyEvent({
          type: "success",
          code: "CHAIRMAN_UPDATED",
          message: `Chairman updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRMAN_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /chairman/:id
 */
router.delete("/chairman/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    await chairman.delete(databaseName, id);

    return sendSuccess(res, {
      code: "CHAIRMAN_DELETED",
      message: "Chairman deleted successfully",

      events: [
        createNotifyEvent({
          type: "error",
          code: "CHAIRMAN_DELETED",
          message: `Chairman deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRMAN_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
