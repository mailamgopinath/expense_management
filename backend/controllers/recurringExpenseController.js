
const db = require("../config/db");
const { getNextPaymentDate } = require("../services/recurringExpenseService");

const validFrequencies = ["daily", "weekly", "monthly", "yearly"];

// Create recurring expense
exports.createRecurringExpense = async (req, res) => {
    try {
        const userId = req.user.id;

        const {
            title,
            category,
            amount,
            frequency,
            start_date,
            end_date,
            description
        } = req.body;

        if (!title || !category || !amount || !frequency || !start_date) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({
                message: "Amount must be greater than zero"
            });
        }

        if (!validFrequencies.includes(frequency)) {
            return res.status(400).json({
                message: "Invalid recurring frequency"
            });
        }

        const startDate = new Date(`${start_date}T00:00:00.000Z`);

        if (
            Number.isNaN(startDate.getTime()) ||
            startDate.toISOString().slice(0, 10) !== start_date
        ) {
            return res.status(400).json({
                message: "Invalid start date"
            });
        }

        if (end_date && end_date < start_date) {
            return res.status(400).json({
                message: "End date cannot be before start date"
            });
        }

        const [result] = await db.query(
            `INSERT INTO recurring_expenses
            (user_id, title, category, amount, frequency,
             start_date, next_payment_date, end_date, description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                userId,
                title.trim(),
                category,
                Number(amount),
                frequency,
                start_date,
                start_date,
                end_date || null,
                description || null
            ]
        );

        res.status(201).json({
            message: "Recurring expense created successfully",
            id: result.insertId
        });

    } catch (error) {
        console.error("Create recurring expense:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};

// Get all recurring expenses
exports.getRecurringExpenses = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT *
             FROM recurring_expenses
             WHERE user_id = ?
             ORDER BY next_payment_date ASC`,
            [req.user.id]
        );

        res.status(200).json(rows);

    } catch (error) {
        console.error("Get recurring expenses:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};

// Update recurring expense
exports.updateRecurringExpense = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        const {
            title,
            category,
            amount,
            frequency,
            start_date,
            end_date,
            description
        } = req.body;

        if (
            !title ||
            !category ||
            !amount ||
            !frequency ||
            !start_date ||
            !validFrequencies.includes(frequency) ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                message: "Please provide valid recurring expense details"
            });
        }

        if (end_date && end_date < start_date) {
            return res.status(400).json({
                message: "End date cannot be before start date"
            });
        }

        const [result] = await db.query(
            `UPDATE recurring_expenses
             SET title = ?,
                 category = ?,
                 amount = ?,
                 frequency = ?,
                 start_date = ?,
                 next_payment_date = ?,
                 end_date = ?,
                 description = ?
             WHERE id = ? AND user_id = ?`,
            [
                title.trim(),
                category,
                Number(amount),
                frequency,
                start_date,
                start_date,
                end_date || null,
                description || null,
                id,
                userId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Recurring expense not found"
            });
        }

        res.json({
            message: "Recurring expense updated successfully"
        });

    } catch (error) {
        console.error("Update recurring expense:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};

// Pause or resume recurring expense
exports.updateRecurringStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!["active", "paused", "completed"].includes(status)) {
            return res.status(400).json({
                message: "Invalid status"
            });
        }

        const [result] = await db.query(
            `UPDATE recurring_expenses
             SET status = ?
             WHERE id = ? AND user_id = ?`,
            [status, req.params.id, req.user.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Recurring expense not found"
            });
        }

        res.json({
            message: `Recurring expense ${status} successfully`
        });

    } catch (error) {
        console.error("Update recurring status:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};

// Delete recurring expense
exports.deleteRecurringExpense = async (req, res) => {
    try {
        const [result] = await db.query(
            `DELETE FROM recurring_expenses
             WHERE id = ? AND user_id = ?`,
            [req.params.id, req.user.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Recurring expense not found"
            });
        }

        res.json({
            message: "Recurring expense deleted successfully"
        });

    } catch (error) {
        console.error("Delete recurring expense:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
};
