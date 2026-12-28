
const db = require("../config/db");

// Get Default + User Custom Categories
exports.getCategories = async (req, res) => {
    try {
        const userId = req.user.id;
        const { type, search } = req.query;

        let sql = `
            SELECT id, name, type, user_id, is_active
            FROM categories
            WHERE is_active = 1
              AND (user_id IS NULL OR user_id = ?)
        `;

        const params = [userId];

        if (type) {
            if (!["income", "expense"].includes(type)) {
                return res.status(400).json({
                    message: "Invalid category type"
                });
            }

            sql += " AND type = ?";
            params.push(type);
        }

        if (search) {
            sql += " AND name LIKE ?";
            params.push(`%${search}%`);
        }

        sql += " ORDER BY type ASC, name ASC";

        const [categories] = await db.query(sql, params);

        res.status(200).json({
            categories
        });

    } catch (error) {
        console.error("Get Categories Error:", error);
        res.status(500).json({
            message: "Unable to fetch categories"
        });
    }
};

// Add Custom Category
exports.addCategory = async (req, res) => {
    try {
        const userId = req.user.id;
        const { name, type } = req.body;

        if (!name || !name.trim() || !type) {
            return res.status(400).json({
                message: "Category name and type are required"
            });
        }

        const categoryName = name.trim();

        if (!["income", "expense"].includes(type)) {
            return res.status(400).json({
                message: "Category type must be income or expense"
            });
        }

        if (categoryName.length > 100) {
            return res.status(400).json({
                message: "Category name cannot exceed 100 characters"
            });
        }

        const [existing] = await db.query(
            `SELECT id FROM categories
             WHERE LOWER(name) = LOWER(?)
               AND type = ?
               AND (user_id IS NULL OR user_id = ?)
             LIMIT 1`,
            [categoryName, type, userId]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: "This category already exists"
            });
        }

        const [result] = await db.query(
            `INSERT INTO categories (user_id, name, type)
             VALUES (?, ?, ?)`,
            [userId, categoryName, type]
        );

        res.status(201).json({
            message: "Category created successfully",
            categoryId: result.insertId
        });

    } catch (error) {
        console.error("Add Category Error:", error);
        res.status(500).json({
            message: "Unable to create category"
        });
    }
};

// Update Custom Category
exports.updateCategory = async (req, res) => {
    try {
        const userId = req.user.id;
        const categoryId = req.params.id;
        const { name, type } = req.body;

        if (!name || !name.trim() || !type) {
            return res.status(400).json({
                message: "Category name and type are required"
            });
        }

        const categoryName = name.trim();

        if (!["income", "expense"].includes(type)) {
            return res.status(400).json({
                message: "Invalid category type"
            });
        }

        if (categoryName.length > 100) {
            return res.status(400).json({
                message: "Category name cannot exceed 100 characters"
            });
        }

        // Check ownership: users can edit only their custom categories
        const [owned] = await db.query(
            `SELECT id FROM categories
             WHERE id = ? AND user_id = ? AND is_active = 1`,
            [categoryId, userId]
        );

        if (owned.length === 0) {
            return res.status(404).json({
                message: "Custom category not found"
            });
        }

        const [duplicate] = await db.query(
            `SELECT id FROM categories
             WHERE LOWER(name) = LOWER(?)
               AND type = ?
               AND (user_id IS NULL OR user_id = ?)
               AND id != ?
             LIMIT 1`,
            [categoryName, type, userId, categoryId]
        );

        if (duplicate.length > 0) {
            return res.status(409).json({
                message: "This category already exists"
            });
        }

        await db.query(
            `UPDATE categories
             SET name = ?, type = ?
             WHERE id = ? AND user_id = ?`,
            [categoryName, type, categoryId, userId]
        );

        res.status(200).json({
            message: "Category updated successfully"
        });

    } catch (error) {
        console.error("Update Category Error:", error);
        res.status(500).json({
            message: "Unable to update category"
        });
    }
};

// Deactivate Custom Category
exports.deleteCategory = async (req, res) => {
    try {
        const [result] = await db.query(
            `UPDATE categories
             SET is_active = 0
             WHERE id = ? AND user_id = ? AND is_active = 1`,
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Custom category not found"
            });
        }

        res.status(200).json({
            message: "Category deactivated successfully"
        });

    } catch (error) {
        console.error("Delete Category Error:", error);
        res.status(500).json({
            message: "Unable to deactivate category"
        });
    }
};
