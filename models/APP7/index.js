/**
 * ==========================================================
 * 📄 File: models/APP7/index.js
 * ==========================================================
 *
 * Function:
 * - Central export for APP7 models
 *
 * ==========================================================
 */

import chatRoom from "./chatRoom.js";
import chatRoomMember from "./chatRoomMember.js";
import message from "./message.js";
import messageRead from "./messageRead.js";
import messageAttachment from "./messageAttachment.js";
import ocr from "./../OCR/ocr.js";
import Category from "./../OCR/category.js";
import carLicense from "./../OCR/carLicense.js";

export { chatRoom, chatRoomMember, message, messageRead, messageAttachment };

export default {
    chatRoom,
    chatRoomMember,
    message,
    messageRead,
    messageAttachment,
    ocr,
    Category,
    carLicense,
};
