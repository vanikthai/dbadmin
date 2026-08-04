import express from "express";
import { isDatabaseConnected } from "../config/database.js";

import createDbRoute from "./create_db.js";
import programRegistryRoutes from "./programRegistry.js";
import tabledesignRoutes from "./tabledesign.js";

import loginRoutes from "./JS5_DBADMIN/login.js";
import registerRoutes from "./JS5_DBADMIN/register.js";

import loginAPP3 from "./APP3/login.js";
import registerAPP3 from "./APP3/register.js";
import usersAPP3 from "./APP3/users.js";
import unitAPP3 from "./APP3/unit.js";
import userOnlineAPP3 from "./APP3/user_online.js";
import useruser_face_photosAPP3 from "./APP3/user_face_photos.js";
import useruser_ser_face_embeddingsAPP3 from "./APP3/user_face_embeddings.js";
import useruser_face_login_logsAPP3 from "./APP3/face_login_logs.js";
import face_authAPP3 from "./APP3/face_auth.js";

import APP4chairpersons from "./APP4/chairpersons.js";
import APP4dailySchedule from "./APP4/dailySchedule.js";
import APP4participants from "./APP4/participants.js";
import APP4scheduleTimeline from "./APP4/scheduleTimelineRouter.js";
import APP4ViewDaily from "./APP4/view_daily.js";
import APP4edit_wisazs from "./APP4/edit_wisazs.js";
import APP4dialy_report from "./APP4/responsible_dialy_report.router.js";

import APP5_districtRoute from "./APP5/districtRoute.js";
import APP5_provinceRoute from "./APP5/provinceRoute.js";
import APP5_subdistrictRoute from "./APP5/subdistrictRoute.js";
import APP5_locationRoutes from "./APP5/locationRoutes.js";
import APP5_villageRoutes from "./APP5/villageRoute.js";
import APP5_location_report_router from "./APP5/location_report_router.js";
import APP5_checkpointRoute from "./APP5/checkpointRoute.js";

import APP6_chairman from "./APP6/chairman.js";
import APP6_officer from "./APP6/officer.js";
import APP6_meeting from "./APP6/meeting.js";
import APP6_unit from "./APP6/unit.js";

import APP7_index from "./APP7/index.js";

import dbClientConnex from "./db_client_connex.js";

const router = express.Router();

/* ============================================================
   AUTH GUARD
============================================================ */
function requireAuth(req, res, next) {
    if (req.isAuthenticated && req.isAuthenticated()) {
        return next();
    }

    return res.redirect("/login");
}

/* ============================================================
   Dashboard
============================================================ */
router.get("/", requireAuth, (req, res) => {
    res.render("dashboard", {
        title: "Dashboard",
        dbConnected: isDatabaseConnected(),
        user: req.user,
    });
});

/* ============================================================
   Auth Routes (Admin)
============================================================ */
router.use("/login", loginRoutes);
router.use("/register", registerRoutes);

/* ============================================================
   Program API (APP3)
   ไม่ต้อง login
============================================================ */
router.use("/api/app3", loginAPP3);
router.use("/api/app3", registerAPP3);
router.use("/api/app3", usersAPP3);
router.use("/api/app3", unitAPP3);
router.use("/api/app3", userOnlineAPP3);
router.use("/api/app3", useruser_face_photosAPP3);
router.use("/api/app3", useruser_ser_face_embeddingsAPP3);
router.use("/api/app3", useruser_face_login_logsAPP3);
router.use("/api/app3", face_authAPP3);
//* ============================================================
//   Program API (APP4)
//   ไม่ต้อง login
//============================================================ */

router.use("/api/app4", APP4chairpersons);
router.use("/api/app4", APP4dailySchedule);
router.use("/api/app4", APP4participants);
router.use("/api/app4", APP4scheduleTimeline);
router.use("/api/app4", APP4ViewDaily);
router.use("/api/app4", APP4edit_wisazs);
router.use("/api/app4", APP4dialy_report);

//* ============================================================
//   Program API (APP5)
//   ไม่ต้อง login
//============================================================ */

router.use("/api/app5", APP5_districtRoute);
router.use("/api/app5", APP5_provinceRoute);
router.use("/api/app5", APP5_subdistrictRoute);
router.use("/api/app5", APP5_locationRoutes);
router.use("/api/app5", APP5_villageRoutes);
router.use("/api/app5", APP5_location_report_router);
router.use("/api/app5", APP5_checkpointRoute);

//=============================================================
//   Program API (APP6)
//============================================================ */
router.use("/api/app6", APP6_chairman);
router.use("/api/app6", APP6_officer);
router.use("/api/app6", APP6_meeting);
router.use("/api/app6", APP6_unit);

//=============================================================
//   Program API (APP7)
//============================================================ */
router.use("/api/app7", APP7_index);

/* ============================================================
   DB Client API
============================================================ */
router.use("/api/db", dbClientConnex);

/* ============================================================
   Protected Routes
============================================================ */
const protectedRoutes = express.Router();

protectedRoutes.use(requireAuth);

/* Program Registry */
protectedRoutes.use("/programs", programRegistryRoutes);

/* Table Designer */
protectedRoutes.use("/tabledesign", tabledesignRoutes);

/* Database Admin */
protectedRoutes.use("/admin", createDbRoute);

router.use("/", protectedRoutes);

/* ============================================================
   Logout
============================================================ */
router.get("/logout", (req, res, next) => {
    if (!req.user) {
        return res.redirect("/login");
    }

    req.logout((err) => {
        if (err) return next(err);

        if (req.session) {
            req.session.destroy(() => {
                res.clearCookie("js5admin.sid");
                return res.redirect("/login");
            });
        } else {
            return res.redirect("/login");
        }
    });
});

export default router;
