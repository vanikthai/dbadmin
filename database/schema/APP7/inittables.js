/**
 * 📄 File: database/schema/APP7/inittables.js
 * Program: APP7
 *
 * Responsibility:
 * - Initialize all tables for APP7 program
 * - Central schema orchestrator
 * - Idempotent (safe to run multiple times)
 */

import { notify } from "../../../core/notifier.js";

import { initChatRoomMembersSchema } from "./chat_room_members.js";
import { initChatRoomsSchema } from "./chat_rooms.js";
import { initMessageAttachmentsSchema } from "./message_attachments.js";
import { initMessageReadsSchema } from "./message_reads.js";
import { initMessagesSchema } from "./messages.js";
import { initOCRSchema } from "./../OCR/ocr.js";
import { initCategorySchema } from "./../OCR/category.js";
import { initCarLicenseSchema } from "./../OCR/carLicense.js";
/**
 * Initialize all APP7 tables
 * @param {string} databaseName
 */
export async function initTables(databaseName) {
    if (!databaseName || typeof databaseName !== "string") {
        throw new Error("Database name is required");
    }

    try {
        // ✅ run ทีละตัว (เสถียรกว่า)
        await initChatRoomsSchema(databaseName);

        await initChatRoomMembersSchema(databaseName);

        await initMessagesSchema(databaseName);

        await initMessageReadsSchema(databaseName);

        await initMessageAttachmentsSchema(databaseName);

        await initOCRSchema(databaseName);

        await initCategorySchema(databaseName);

        await initCarLicenseSchema(databaseName);

        notify({
            type: "success",
            code: "JS5_SCHEMA_ALL_READY",
            message: `All APP7 tables ready in ${databaseName}`,
            data: { database: databaseName },
            target: "all",
        });

        return true;
    } catch (err) {
        notify({
            type: "error",
            code: "JS5_SCHEMA_INIT_FAILED",
            message: err.message,
            data: { database: databaseName },
            target: "all",
        });

        throw err;
    }
}
