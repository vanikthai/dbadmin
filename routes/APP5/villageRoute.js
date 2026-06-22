/**
 * 📄 File: routes/APP5/villageRoute.js
 */

import { Router } from "express";

import {
  createVillage,
  getVillagesBySubdistrict,
  updateVillage,
  deleteVillage,
  searchVillages
} from "../../models/APP5/villageService.js";

import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import {
  sendSuccess,
  sendError,
  createNotifyEvent
} from "../../core/response.js";

const router = Router();

/**
 * ------------------------------------------------
 * GET /village?subdistrict_id=
 * ------------------------------------------------
 */
router.get("/village", programDatabaseMiddleware, async (req, res) => {

  const subdistrict_id = Number(req.query.subdistrict_id);

  try {

    if (!subdistrict_id) {
      return sendError(res, {
        status: 400,
        code: "SUBDISTRICT_ID_REQUIRED",
        message: "subdistrict_id is required"
      });
    }

    const data = await getVillagesBySubdistrict(subdistrict_id);

    return sendSuccess(res, {
      code: "VILLAGE_LIST",
      message: "Village list retrieved successfully",
      data
    });

  } catch (err) {

    return sendError(res, {
      status: 500,
      code: "VILLAGE_FETCH_FAILED",
      message: err.message
    });

  }

});

/**
 * ------------------------------------------------
 * POST /village
 * ------------------------------------------------
 */
router.post(
  "/village",
  programDatabaseMiddleware,
  async (req, res) => {

    let {
      village,
      subdistrict_id,
      description = {}
    } = req.body;

    subdistrict_id =
      Number(subdistrict_id);

    try {

      if (
        !village ||
        typeof village !== "string" ||
        !village.trim() ||
        !subdistrict_id
      ) {

        return sendError(res, {

          status: 400,

          code: "INVALID_INPUT",

          message:
            "village and valid subdistrict_id are required"

        });

      }

      const result =
        await createVillage(

          village,

          subdistrict_id,

          description

        );

      notify(createNotifyEvent({

        type: "success",

        code: "APP5_VILLAGE_CREATED",

        message:
          `Village created id=${result.village_id}`,

        data: result

      }));

      return sendSuccess(res, {

        code: "VILLAGE_CREATED",

        message:
          "Village created successfully",

        data: result

      });

    } catch (err) {

      notify(createNotifyEvent({

        type: "error",

        code: "APP5_VILLAGE_CREATE_FAILED",

        message: err.message

      }));

      return sendError(res, {

        status: 400,

        code: "VILLAGE_CREATE_FAILED",

        message: err.message

      });

    }

  }
);

/**
 * ------------------------------------------------
 * PUT /village/:id
 * ------------------------------------------------
 */
router.put(
  "/village/:id",
  programDatabaseMiddleware,
  async (req, res) => {

    const id =
      Number(req.params.id);

    const {
      village,
      description = {}
    } = req.body;

    try {

      if (
        !id ||
        !village ||
        typeof village !== "string" ||
        !village.trim()
      ) {

        return sendError(res, {

          status: 400,

          code: "INVALID_INPUT",

          message:
            "valid id and village are required"

        });

      }

      await updateVillage(

        id,

        village,

        description

      );

      notify(createNotifyEvent({

        type: "info",

        code: "APP5_VILLAGE_UPDATED",

        message:
          `Village updated id=${id}`

      }));

      return sendSuccess(res, {

        code: "VILLAGE_UPDATED",

        message:
          "Village updated successfully"

      });

    } catch (err) {

      notify(createNotifyEvent({

        type: "error",

        code: "APP5_VILLAGE_UPDATE_FAILED",

        message: err.message

      }));

      return sendError(res, {

        status: 400,

        code: "VILLAGE_UPDATE_FAILED",

        message: err.message

      });

    }

  }
);

/**
 * ------------------------------------------------
 * DELETE /village/:id
 * ------------------------------------------------
 */
router.delete("/village/:id", programDatabaseMiddleware, async (req, res) => {

  const id = Number(req.params.id);

  try {

    if (!id) {
      return sendError(res, {
        status: 400,
        code: "INVALID_ID",
        message: "valid id is required"
      });
    }

    await deleteVillage(id);

    notify(createNotifyEvent({
      type: "warning",
      code: "APP5_VILLAGE_DELETED",
      message: `Village deleted id=${id}`
    }));

    return sendSuccess(res, {
      code: "VILLAGE_DELETED",
      message: "Village deleted successfully"
    });

  } catch (err) {

    notify(createNotifyEvent({
      type: "error",
      code: "APP5_VILLAGE_DELETE_FAILED",
      message: err.message
    }));

    return sendError(res, {
      status: 400,
      code: "VILLAGE_DELETE_FAILED",
      message: err.message
    });

  }

});

/**
 * ------------------------------------------------
 * GET /village/search?q=
 * ------------------------------------------------
 */
router.get("/village/search", programDatabaseMiddleware, async (req, res) => {
  const q = req.query.q;

  try {
    if (!q || typeof q !== "string" || !q.trim()) {
      return sendError(res, {
        status: 400,

        code: "SEARCH_KEYWORD_REQUIRED",

        message: "search keyword is required",
      });
    }

    const data = await searchVillages(q);

    return sendSuccess(res, {
      code: "VILLAGE_SEARCH_SUCCESS",

      message: "Village search completed successfully",

      data,
    });
  } catch (err) {
    notify(
      createNotifyEvent({
        type: "error",

        code: "APP5_VILLAGE_SEARCH_FAILED",

        message: err.message,
      }),
    );

    return sendError(res, {
      status: 500,

      code: "VILLAGE_SEARCH_FAILED",

      message: err.message,
    });
  }
});

export default router;