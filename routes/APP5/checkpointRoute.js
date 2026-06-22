/**
 * 📄 File: routes/APP5/checkpointRoute.js
 * Program: APP5
 */

import { Router } from "express";
import checkpointService from "../../models/APP5/checkpointService.js";

import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

const router = Router();

/**
 * ------------------------------------------------
 * GET /checkpoint
 * ------------------------------------------------
 */
router.get("/checkpoint", programDatabaseMiddleware, async (req, res) => {
  try {
    const data = await checkpointService.getCheckpoints();

    return sendSuccess(res, {
      code: "CHECKPOINT_LIST",
      message: "Checkpoint list retrieved successfully",
      data,
    });
  } catch (err) {
    return sendError(res, {
      status: 500,
      code: "CHECKPOINT_FETCH_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * POST /checkpoint
 * ------------------------------------------------
 */
router.post("/checkpoint", programDatabaseMiddleware, async (req, res) => {
  const { checkpoint } = req.body;

  try {
    if (!checkpoint) {
      return sendError(res, {
        status: 400,
        code: "INVALID_INPUT",
        message: "checkpoint is required",
      });
    }

    const id = await checkpointService.createCheckpoint(undefined, checkpoint);

    notify(
      createNotifyEvent({
        type: "success",
        code: "APP5_CHECKPOINT_CREATED",
        message: `Checkpoint created id=${id}`,
        data: { checkpoint_id: id },
      }),
    );

    return sendSuccess(res, {
      code: "CHECKPOINT_CREATED",
      message: "Checkpoint created successfully",
      data: { checkpoint_id: id },
    });
  } catch (err) {
    notify(
      createNotifyEvent({
        type: "error",
        code: "APP5_CHECKPOINT_CREATE_FAILED",
        message: err.message,
      }),
    );

    return sendError(res, {
      status: 500,
      code: "CHECKPOINT_CREATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * PUT /checkpoint/:id
 * ------------------------------------------------
 */
router.put("/checkpoint/:id", programDatabaseMiddleware, async (req, res) => {
  const { id } = req.params;
  const { checkpoint } = req.body;

  try {
    if (!checkpoint) {
      return sendError(res, {
        status: 400,
        code: "INVALID_INPUT",
        message: "checkpoint is required",
      });
    }

    await checkpointService.updateCheckpoint(undefined, id, checkpoint);

    notify(
      createNotifyEvent({
        type: "info",
        code: "APP5_CHECKPOINT_UPDATED",
        message: `Checkpoint updated id=${id}`,
      }),
    );

    return sendSuccess(res, {
      code: "CHECKPOINT_UPDATED",
      message: "Checkpoint updated successfully",
    });
  } catch (err) {
    notify(
      createNotifyEvent({
        type: "error",
        code: "APP5_CHECKPOINT_UPDATE_FAILED",
        message: err.message,
      }),
    );

    return sendError(res, {
      status: 500,
      code: "CHECKPOINT_UPDATE_FAILED",
      message: err.message,
    });
  }
});

/**
 * ------------------------------------------------
 * DELETE /checkpoint/:id
 * ------------------------------------------------
 */
router.delete("/checkpoint/:id", programDatabaseMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    await checkpointService.deleteCheckpoint(undefined, id);

    notify(
      createNotifyEvent({
        type: "warning",
        code: "APP5_CHECKPOINT_DELETED",
        message: `Checkpoint deleted id=${id}`,
      }),
    );

    return sendSuccess(res, {
      code: "CHECKPOINT_DELETED",
      message: "Checkpoint deleted successfully",
    });
  } catch (err) {
    notify(
      createNotifyEvent({
        type: "error",
        code: "APP5_CHECKPOINT_DELETE_FAILED",
        message: err.message,
      }),
    );

    return sendError(res, {
      status: 500,
      code: "CHECKPOINT_DELETE_FAILED",
      message: err.message,
    });
  }
});

export default router;
