
const db = require("../config/db");

// Add Expense
exports.addExpense = async (req, res) => {
    try {
        const userId = req.user.id;
        const {
            title,
            category,
            amount,
            expense_date,
            payment_method,
            description
        } = req.body;

        if (!title || !category || !amount || !expense_date || !payment_method) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        if (Number(amount) <= 0 || !Number.isFinite(Number(amount))) {
            return res.status(400).json({
                message: "Amount must be greater than zero"
            });
        }

        const sql = `
            INSERT INTO expenses
            (user_id, title, category, amount, expense_date,
             payment_method, description)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        const [result] = await db.query(sql, [
            userId,
            title,
            category,
            amount,
            expense_date,
            payment_method,
            description || null
        ]);

        res.status(201).json({
            message: "Expense added successfully",
            expenseId: result.insertId
        });

    } catch (error) {
        console.error("Add Expense Error:", error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
};

// Get Expenses with Search and Filters
exports.getExpenses = async (req, res) => {
    try {
        const userId = req.user.id;
        const {
            search,
            category,
            payment_method,
            startDate,
            endDate
        } = req.query;

        let sql = "SELECT * FROM expenses WHERE user_id = ?";
        const params = [userId];

        if (search) {
            sql += " AND title LIKE ?";
            params.push(`%${search}%`);
        }

        if (category) {
            sql += " AND category = ?";
            params.push(category);
        }

        if (payment_method) {
            sql += " AND payment_method = ?";
            params.push(payment_method);
        }

        if (startDate) {
            sql += " AND expense_date >= ?";
            params.push(startDate);
        }

        if (endDate) {
            sql += " AND expense_date <= ?";
            params.push(endDate);
        }

        sql += " ORDER BY expense_date DESC, id DESC";

        const [expenses] = await db.query(sql, params);

        const totalExpense = expenses.reduce(
            (total, expense) => total + Number(expense.amount),
            0
        );

        res.status(200).json({
            expenses,
            totalExpense
        });

    } catch (error) {
        console.error("Get Expenses Error:", error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
};

// Get Single Expense
exports.getExpenseById = async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM expenses WHERE id = ? AND user_id = ?",
            [req.params.id, req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        res.status(200).json({ expense: rows[0] });

    } catch (error) {
        console.error("Get Expense Error:", error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
};

// Update Expense
exports.updateExpense = async (req, res) => {
    try {
        const {
            title,
            category,
            amount,
            expense_date,
            payment_method,
            description
        } = req.body;

        if (!title || !category || !amount || !expense_date || !payment_method) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        if (Number(amount) <= 0 || !Number.isFinite(Number(amount))) {
            return res.status(400).json({
                message: "Amount must be greater than zero"
            });
        }

        const [result] = await db.query(
            `UPDATE expenses
             SET title = ?, category = ?, amount = ?, expense_date = ?,
                 payment_method = ?, description = ?
             WHERE id = ? AND user_id = ?`,
            [
                title,
                category,
                amount,
                expense_date,
                payment_method,
                description || null,
                req.params.id,
                req.user.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        res.status(200).json({
            message: "Expense updated successfully"
        });

    } catch (error) {
        console.error("Update Expense Error:", error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
};

// Delete Expense
exports.deleteExpense = async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM expenses WHERE id = ? AND user_id = ?",
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        res.status(200).json({
            message: "Expense deleted successfully"
        });

    } catch (error) {
        console.error("Delete Expense Error:", error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
};
