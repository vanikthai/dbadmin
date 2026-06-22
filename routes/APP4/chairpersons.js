import { Router } from "express";
import chairpersons from "../../models/APP4/chairpersons.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP4;

const router = Router();

/**
 * 📋 LIST
 * GET /chairpersons
 */
router.get("/chairpersons", programDatabaseMiddleware, async (req, res) => {
  try {
    const databaseName = DEFAULT_DB;

    const data = await chairpersons.list(databaseName, req.program);

    return sendSuccess(res, {
      code: "CHAIRPERSONS_LIST",
      message: "Chairpersons list retrieved",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRPERSONS_LIST_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY ID
 * GET /chairpersons/:id
 */
router.get("/chairpersons/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    const data = await chairpersons.findById(databaseName, id);

    if (!data) {
      return sendError(res, {
        status: 404,
        code: "CHAIRPERSONS_NOT_FOUND",
        message: "Chairpersons not found",
      });
    }

    return sendSuccess(res, {
      code: "CHAIRPERSONS_FOUND",
      message: "Chairpersons retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRPERSONS_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * 🔍 FIND BY NAME
 * GET /chairpersons/search/:name
 */
router.get("/chairpersons/search/:name", programDatabaseMiddleware, async (req, res) => {
  const name = req.params.name;

  try {
    const databaseName = DEFAULT_DB;

    const data = await chairpersons.findByName(databaseName, name);

    return sendSuccess(res, {
      code: "CHAIRPERSONS_SEARCH_RESULT",
      message: "Search completed",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRPERSONS_SEARCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ➕ ADD NEW
 * POST /chairpersons
 */
router.post("/chairpersons", programDatabaseMiddleware, async (req, res) => {
  const { chairpersons: chairList } = req.body;

  if (!Array.isArray(chairList)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "chairpersons array required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    const id = await chairpersons.addNew(databaseName, chairList, req.program);

    return sendSuccess(res, {
      code: "CHAIRPERSONS_CREATED",
      message: "Chairpersons created successfully",
      data: { id },
      events: [
        createNotifyEvent({
          target: "user",
          type: "success",
          code: "CHAIRPERSONS_CREATED",
          message: `Chairpersons created id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRPERSONS_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ✏️ UPDATE
 * PUT /chairpersons/:id
 */
router.put("/chairpersons/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const { chairpersons: chairList } = req.body;

  if (!Array.isArray(chairList)) {
    return sendError(res, {
      status: 400,
      code: "INVALID_INPUT",
      message: "chairpersons array required",
    });
  }

  try {
    const databaseName = DEFAULT_DB;

    await chairpersons.update(databaseName, id, chairList);

    return sendSuccess(res, {
      code: "CHAIRPERSONS_UPDATED",
      message: "Chairpersons updated successfully",
      events: [
        createNotifyEvent({
          type: "success",
          code: "CHAIRPERSONS_UPDATED",
          message: `Chairpersons updated id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRPERSONS_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ❌ DELETE
 * DELETE /chairpersons/:id
 */
router.delete("/chairpersons/:id", programDatabaseMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  try {
    const databaseName = DEFAULT_DB;

    await chairpersons.delete(databaseName, id);

    return sendSuccess(res, {
      code: "CHAIRPERSONS_DELETED",
      message: "Chairpersons deleted successfully",
      events: [
        createNotifyEvent({
          type: "error",
          code: "CHAIRPERSONS_DELETED",
          message: `Chairpersons deleted id=${id}`,
        }),
      ],
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHAIRPERSONS_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
