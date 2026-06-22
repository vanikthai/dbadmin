/**
 * 📄 File: routes/locationRoute.js
 */

import express from "express";

import {
  createLocation,
  getLocations,
  searchLocations,
  updateLocation,
  deleteLocation,
  searchLocationsByVillageId,
  searchLocationsBySubdistrictId,
  searchLocationsNearby,
  touchLocationUpdatedAt,
  updateLocationImagePath,
} from "../../models/APP5/locationService.js";

import { notify } from "../../core/notifier.js";

import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";

const router = express.Router();

/* ============================================================
   ROUTE NOTIFY HELPER
============================================================ */

function notifyRoute(message, type = "info") {
  return (req, res, next) => {
    try {
      const filePath = new URL(import.meta.url).pathname;

      notify({
        type,

        code: "ข้อมูลตำแหน่งพิกัด",

        message,

        target: "role",

        role: "admin",

        data: {
          file: filePath,

          method: req.method,

          path: req.originalUrl,

          body: req.body || {},

          query: req.query || {},
        },

        time: Date.now(),
      });
    } catch (err) {
      console.error("🔴 notifyRoute ERROR:", err.message);
    }

    next();
  };
}

/* ============================================================
   LIST
============================================================ */

router.get(
  "/location",

  programDatabaseMiddleware,

  async (req, res) => {
    try {
      console.log("📥 GET /location");

      const data = await getLocations();

      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      console.error("🔴 LOCATION LIST ERROR:", err.message);

      return res.status(500).json({
        success: false,

        message: err.message,
      });
    }
  },
);

/* ============================================================
   SEARCH location by name or code
============================================================ */

router.get(
  "/location/search",

  programDatabaseMiddleware,

  (req, res, next) => {
    console.log("📥 GET /location/search");

    console.log("Query:", req.query);

    next();
  },

  notifyRoute("ค้นหาตำแหน่งพิกัด"),

  async (req, res) => {
    try {
      const q = req.query.q;

      const data = await searchLocations(q);

      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      console.error("🔴 LOCATION SEARCH ERROR:", err.message);

      return res.status(500).json({
        success: false,

        message: err.message,
      });
    }
  },
);

/* ============================================================
   SEARCH NEARBY LOCATIONS
============================================================ */

router.get(
  "/location/search-nearby",

  programDatabaseMiddleware,

  (req, res, next) => {
    console.log("📥 GET /location/search-nearby");

    console.log("Query:", req.query);

    next();
  },

  notifyRoute("ค้นหาตำแหน่งใกล้เคียง"),

  async (req, res) => {
    try {
      const latitude = Number(req.query.latitude);

      const longitude = Number(req.query.longitude);

      const radiusKm = req.query.radiusKm ? Number(req.query.radiusKm) : 1;

      if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
        return res.status(400).json({
          success: false,

          message: "latitude and longitude are required",
        });
      }

      const data = await searchLocationsNearby(latitude, longitude, radiusKm);

      return res.json({
        success: true,

        data,
      });
    } catch (err) {
      console.error("🔴 LOCATION SEARCH NEARBY ERROR:", err.message);

      return res.status(500).json({
        success: false,

        message: err.message,
      });
    }
  },
);

/* ============================================================
   SEARCH BY VILLAGE ID
============================================================ */

router.get(
  "/location/search/village/:village_id",

  programDatabaseMiddleware,

  (req, res, next) => {
    console.log("📥 GET /location/search/village/:village_id");
    console.log("Params:", req.params);

    next();
  },

  notifyRoute("ค้นหาตำแหน่งจาก village_id"),

  async (req, res) => {
    try {
      const villageId = Number(req.params.village_id);

      // Validate
      if (!Number.isInteger(villageId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid village_id",
        });
      }

      const data = await searchLocationsByVillageId(villageId);

      return res.status(200).json({
        success: true,
        data: Array.isArray(data) ? data : [],
      });
    } catch (err) {
      console.error("🔴 LOCATION SEARCH ERROR:", err);

      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  },
);

/* ============================================================
   SEARCH BY SUBDISTRICT ID
============================================================ */

router.get(
  "/location/search/subdistrict/:subdistrict_id",

  programDatabaseMiddleware,

  (req, res, next) => {
    console.log("📥 GET /location/search/subdistrict/:subdistrict_id");

    console.log("Params:", req.params);

    next();
  },

  notifyRoute("ค้นหาตำแหน่งจาก subdistrict_id"),

  async (req, res) => {
    try {
      const subdistrictId = req.params.subdistrict_id;

      const data = await searchLocationsBySubdistrictId(subdistrictId);

      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      console.error("🔴 LOCATION SEARCH ERROR:", err.message);

      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  },
);

/* ============================================================
   CREATE
============================================================ */

router.post(
  "/location",

  programDatabaseMiddleware,

  (req, res, next) => {
    console.log("📥 POST /location");

    console.log("📦 BODY:", req.body);

    next();
  },

  notifyRoute("ข้อมูลตำแหน่งถูกสร้าง", "success"),

  async (req, res) => {
    try {
      console.log("🚀 CALL createLocation()");

      const data = await createLocation(req.body);

      console.log("✅ LOCATION CREATED:", data);

      return res.status(201).json({
        success: true,
        data,
      });
    } catch (err) {
      console.error("🔴 LOCATION CREATE ERROR:", err.message);

      console.error(err);

      return res.status(500).json({
        success: false,

        message: err.message,
      });
    }
  },
);

/* ============================================================
   UPDATE
============================================================ */

router.put(
  "/location/:id",

  programDatabaseMiddleware,

  (req, res, next) => {
    console.log("📥 PUT /location/:id");

    console.log("🆔 ID:", req.params.id);

    console.log("📦 BODY:", req.body);

    next();
  },

  notifyRoute("ข้อมูลตำแหน่งถูกอัปเดต", "warning"),

  async (req, res) => {
    try {
      const { id } = req.params;

      const success = await updateLocation(id, req.body);

      return res.json({
        success,

        message: "Location updated successfully",
      });
    } catch (err) {
      console.error("🔴 LOCATION UPDATE ERROR:", err.message);

      return res.status(500).json({
        success: false,

        message: err.message,
      });
    }
  },
);
/* ============================================================
   UPDATE IMAGE PATH
============================================================ */
router.put(
  "/location-image/:id/image",

  programDatabaseMiddleware,

  (req, res, next) => {
    console.log("=================================");
    console.log("🔥 LOCATION IMAGE ROUTE HIT");
    console.log("METHOD:", req.method);
    console.log("URL:", req.originalUrl);
    console.log("ID:", req.params.id);
    console.log("BODY:", req.body);
    console.log("=================================");

    next();
  },

  notifyRoute("อัปเดตรูปภาพตำแหน่งสำเร็จ", "info"),

  async (req, res) => {
    try {
      const { id } = req.params;

      const { image_path } = req.body;

      const success = await updateLocationImagePath(id, image_path);

      return res.json({
        success,
        message: "Location image updated successfully",
      });
    } catch (err) {
      console.error("🔴 LOCATION IMAGE UPDATE ERROR:", err.message);

      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  },
);
/* ============================================================
   DELETE
============================================================ */

router.delete(
  "/location/:id",

  programDatabaseMiddleware,

  (req, res, next) => {
    console.log("📥 DELETE /location/:id");

    console.log("🆔 ID:", req.params.id);

    next();
  },

  notifyRoute("ข้อมูลตำแหน่งถูกลบ", "error"),

  async (req, res) => {
    try {
      const { id } = req.params;

      const success = await deleteLocation(id);

      return res.json({
        success,

        message: "Location deleted successfully",
      });
    } catch (err) {
      console.error("🔴 LOCATION DELETE ERROR:", err.message);

      return res.status(500).json({
        success: false,

        message: err.message,
      });
    }
  },
);
/* ============================================================
   UPDATE LOCATION UPDATED_AT
============================================================ */

router.put(
  "/location/:id/touch",

  programDatabaseMiddleware,

  (req, res, next) => {
    console.log("📥 PUT /location/:id/touch");

    console.log("🆔 LOCATION ID:", req.params.id);

    next();
  },

  notifyRoute("อัปเดตสถานะตำแหน่งแล้ว", "success"),

  async (req, res) => {
    try {
      // ======================================================
      // PARAMS
      // ======================================================
      const { id } = req.params;

      // ======================================================
      // BODY
      // ======================================================
      const { description = {} } = req.body;

      // ======================================================
      // UPDATE
      // ======================================================
      const success = await touchLocationUpdatedAt(
        id,

        description,
      );

      // ======================================================
      // RESPONSE
      // ======================================================
      return res.json({
        success,

        message: "Location updated successfully",
      });
    } catch (err) {
      // ======================================================
      // ERROR
      // ======================================================
      console.error("🔴 LOCATION UPDATE ERROR:", err.message);

      return res.status(500).json({
        success: false,

        message: err.message,
      });
    }
  },
);

export default router;
