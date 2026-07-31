/**
 * ==========================================================
 * 📄 File: routes/APP7/index.js
 * ==========================================================
 *
 * APP7 Route Aggregator
 *
 * ==========================================================
 */

import { Router } from "express";

import chatRoomRouter from "./chatRoom.js";
import chatRoomMemberRouter from "./chatRoomMember.js";
import messageRouter from "./message.js";
import messageReadRouter from "./messageRead.js";
import messageAttachmentRouter from "./messageAttachment.js";
import OcrRouter from "./../OCR/ocr.js";
import categoryRouter from "./../OCR/category.js";
import categoryReportRouter from "./../OCR/report.js";

const router = Router();

router.use(chatRoomRouter);
router.use(chatRoomMemberRouter);

router.use(messageRouter);
router.use(messageReadRouter);
router.use(messageAttachmentRouter);
router.use(OcrRouter);
router.use(categoryRouter);
router.use(categoryReportRouter);

export default router;
