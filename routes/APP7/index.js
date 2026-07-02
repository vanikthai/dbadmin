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

const router = Router();

router.use(chatRoomRouter);
router.use(chatRoomMemberRouter);

router.use(messageRouter);
router.use(messageReadRouter);
router.use(messageAttachmentRouter);

export default router;
