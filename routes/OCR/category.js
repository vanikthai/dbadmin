/**
 * ==========================================================
 * 📄 File: routes/OCR/category.js
 * ==========================================================
 *
 * Program : OCR
 * Database: MySQL (Dynamic per databaseName or req.db)
 *
 * ==========================================================
 */

import { Router } from "express";
import category from "../../models/OCR/category.js";

import { notify } from "../../core/notifier.js";
import { programDatabaseMiddleware } from "../../middleware/programDatabaseMiddleware.js";
import { sendSuccess, sendError, createNotifyEvent } from "../../core/response.js";

import { DATABASES } from "../../config/constants.js";

const DEFAULT_DB = DATABASES.APP7;

const router = Router();

/**
 * ------------------------------------------------
 * GET /category/:id
 * Find Category by id
 * ------------------------------------------------
 */
router.get("/category/:id", programDatabaseMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const databaseName = DEFAULT_DB;

        const data = await category.findById(databaseName, id);

        if (!data) {
            return sendError(res, {
                status: 404,
                code: "CATEGORY_NOT_FOUND",
                message: "Category not found",
            });
        }

        return sendSuccess(res, {
            code: "CATEGORY_FOUND",
            message: "Category retrieved successfully",
            data,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CATEGORY_FETCH_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * GET /category
 * Get All Categories
 * ------------------------------------------------
 */
router.get("/category", programDatabaseMiddleware, async (req, res) => {
    try {
        const databaseName = DEFAULT_DB;

        const list = await category.getAll(databaseName, req.program);

        return sendSuccess(res, {
            code: "CATEGORY_LIST",
            message: "Categories retrieved successfully",
            data: list,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CATEGORY_FETCH_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * GET /category/name/:name
 * Find Category by Name
 * ------------------------------------------------
 */
router.get("/category/name/:name", programDatabaseMiddleware, async (req, res) => {
    const { name } = req.params;

    try {
        const databaseName = DEFAULT_DB;

        const data = await category.findByName(databaseName, name, req.program);

        if (!data) {
            return sendError(res, {
                status: 404,
                code: "CATEGORY_NOT_FOUND",
                message: "Category not found",
            });
        }

        return sendSuccess(res, {
            code: "CATEGORY_FOUND",
            message: "Category retrieved successfully",
            data,
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CATEGORY_FETCH_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * POST /category
 * Create Category
 * ------------------------------------------------
 */
router.post("/category", programDatabaseMiddleware, async (req, res) => {
    const { category: categoryName } = req.body;

    if (!categoryName) {
        return sendError(res, {
            status: 400,
            code: "INVALID_INPUT",
            message: "Category name required",
        });
    }

    try {
        const databaseName = DEFAULT_DB;

        const id = await category.addCategory(databaseName, categoryName, req.program);

        notify({
            type: "success",
            code: "CATEGORY_CREATED",
            message: `Category created: ${categoryName}`,
            target: "all",
        });

        return sendSuccess(res, {
            code: "CATEGORY_CREATED",
            message: "Category created successfully",
            data: {
                id,
                category: categoryName,
            },
            events: [
                createNotifyEvent({
                    target: "user",
                    type: "success",
                    code: "CATEGORY_CREATED",
                    message: `Category created: ${categoryName}`,
                }),
            ],
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CATEGORY_CREATE_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * POST /category/update
 * Update Category
 * ------------------------------------------------
 */
router.post("/category/update", programDatabaseMiddleware, async (req, res) => {
    const { id, category: categoryName } = req.body;

    if (!id || !categoryName) {
        return sendError(res, {
            status: 400,
            code: "INVALID_INPUT",
            message: "id and category required",
        });
    }

    try {
        const databaseName = DEFAULT_DB;

        await category.updateCategory(databaseName, id, categoryName);

        notify({
            type: "warning",
            code: "CATEGORY_UPDATED",
            message: `Category updated: id=${id} → ${categoryName}`,
            target: "all",
        });

        return sendSuccess(res, {
            code: "CATEGORY_UPDATED",
            message: "Category updated successfully",
            events: [
                createNotifyEvent({
                    target: "user",
                    type: "warning",
                    code: "CATEGORY_UPDATED",
                    message: `Category updated: id=${id} → ${categoryName}`,
                }),
            ],
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CATEGORY_UPDATE_FAILED",
            message: err.message,
        });
    }
});

/**
 * ------------------------------------------------
 * DELETE /category/:id
 * Delete Category
 * ------------------------------------------------
 */
router.delete("/category/:id", programDatabaseMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
        const databaseName = DEFAULT_DB;

        await category.deleteCategory(databaseName, id);

        notify({
            type: "error",
            code: "CATEGORY_DELETED",
            message: `Category deleted: ${id}`,
            target: "all",
        });

        return sendSuccess(res, {
            code: "CATEGORY_DELETED",
            message: "Category deleted successfully",
            events: [
                createNotifyEvent({
                    target: "user",
                    type: "error",
                    code: "CATEGORY_DELETED",
                    message: `Category deleted: ${id}`,
                }),
            ],
        });
    } catch (err) {
        return sendError(res, {
            status: 500,
            code: "CATEGORY_DELETE_FAILED",
            message: err.message,
        });
    }
});

export default router;
