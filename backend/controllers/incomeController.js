
const db = require("../config/db");
// 1. ADD INCOME
exports.addIncome = async (req, res) => {
    try {
        const {
            source,
            category,
            amount,
            income_date,
            description
        } = req.body;

        const user_id = req.user.id;

        if (!source || !category || !amount || !income_date) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({
                message: "Amount must be greater than zero"
            });
        }

        const [result] = await db.execute(
            `INSERT INTO incomes
            (user_id, source, category, amount, income_date, description)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                user_id,
                source,
                category,
                amount,
                income_date,
                description || null
            ]
        );

        res.status(201).json({
            message: "Income added successfully",
            incomeId: result.insertId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to add income"
        });
    }
};


// 2. VIEW ALL INCOME WITH FILTERS
exports.getIncomes = async (req, res) => {
    try {
        const user_id = req.user.id;

        const {
            startDate,
            endDate,
            category
        } = req.query;

        let sql = `
            SELECT id, source, category, amount,
                   income_date, description, created_at
            FROM incomes
            WHERE user_id = ?
        `;

        const params = [user_id];

        if (startDate) {
            sql += " AND income_date >= ?";
            params.push(startDate);
        }

        if (endDate) {
            sql += " AND income_date <= ?";
            params.push(endDate);
        }

        if (category) {
            sql += " AND category = ?";
            params.push(category);
        }

        sql += " ORDER BY income_date DESC, id DESC";

        const [incomes] = await db.execute(sql, params);

        const totalIncome = incomes.reduce(
            (total, income) => total + Number(income.amount),
            0
        );

        res.status(200).json({
            totalIncome,
            totalRecords: incomes.length,
            incomes
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to fetch income records"
        });
    }
};


// 3. GET SINGLE INCOME
exports.getIncomeById = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const [incomes] = await db.execute(
            `SELECT * FROM incomes
             WHERE id = ? AND user_id = ?`,
            [id, user_id]
        );

        if (incomes.length === 0) {
            return res.status(404).json({
                message: "Income record not found"
            });
        }

        res.status(200).json({
            income: incomes[0]
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch income"
        });
    }
};


// 4. UPDATE INCOME
exports.updateIncome = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const {
            source,
            category,
            amount,
            income_date,
            description
        } = req.body;

        if (!source || !category || !amount || !income_date) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({
                message: "Amount must be greater than zero"
            });
        }

        const [result] = await db.execute(
            `UPDATE incomes
             SET source = ?,
                 category = ?,
                 amount = ?,
                 income_date = ?,
                 description = ?
             WHERE id = ? AND user_id = ?`,
            [
                source,
                category,
                amount,
                income_date,
                description || null,
                id,
                user_id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Income record not found"
            });
        }

        res.status(200).json({
            message: "Income updated successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to update income"
        });
    }
};


// 5. DELETE INCOME
exports.deleteIncome = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const [result] = await db.execute(
            `DELETE FROM incomes
             WHERE id = ? AND user_id = ?`,
            [id, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Income record not found"
            });
        }

        res.status(200).json({
            message: "Income deleted successfully"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Failed to delete income"
        });
    }
};
