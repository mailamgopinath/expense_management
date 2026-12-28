
const db = require("../config/db");

// Validate budget details and category ownership
const validateBudget = async (userId, categoryId, amount, month, year) => {
    if (
        !categoryId ||
        !Number.isFinite(Number(amount)) ||
        Number(amount) <= 0 ||
        !Number.isInteger(Number(month)) ||
        Number(month) < 1 ||
        Number(month) > 12 ||
        !Number.isInteger(Number(year)) ||
        Number(year) < 2000 ||
        Number(year) > 9999
    ) {
        return {
            valid: false,
            message: "Please provide valid budget details"
        };
    }

    const [categories] = await db.query(
        `SELECT id, name
         FROM categories
         WHERE id = ?
           AND type = 'expense'
           AND is_active = 1
           AND (user_id IS NULL OR user_id = ?)`,
        [categoryId, userId]
    );

    if (categories.length === 0) {
        return {
            valid: false,
            message: "Invalid expense category"
        };
    }

    return {
        valid: true,
        category: categories[0]
    };
};

// Create Budget
exports.addBudget = async (req, res) => {
    try {
        const userId = req.user.id;

        const {
            category_id,
            budget_amount,
            budget_month,
            budget_year
        } = req.body;

        const validation = await validateBudget(
            userId,
            category_id,
            budget_amount,
            budget_month,
            budget_year
        );

        if (!validation.valid) {
            return res.status(400).json({
                message: validation.message
            });
        }

        const [result] = await db.query(
            `INSERT INTO budgets
             (user_id, category_id, budget_amount,
              budget_month, budget_year)
             VALUES (?, ?, ?, ?, ?)`,
            [
                userId,
                category_id,
                budget_amount,
                budget_month,
                budget_year
            ]
        );

        res.status(201).json({
            message: "Budget created successfully",
            budgetId: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Budget already exists for this category and month"
            });
        }

        console.error("Add Budget Error:", error);

        res.status(500).json({
            message: "Unable to create budget"
        });
    }
};

// Get Budgets with Automatic Expense Calculation
exports.getBudgets = async (req, res) => {
    try {
        const userId = req.user.id;

        const currentDate = new Date();
        const month = Number(
            req.query.month || currentDate.getMonth() + 1
        );
        const year = Number(
            req.query.year || currentDate.getFullYear()
        );

        if (
            !Number.isInteger(month) ||
            month < 1 ||
            month > 12 ||
            !Number.isInteger(year) ||
            year < 2000 ||
            year > 9999
        ) {
            return res.status(400).json({
                message: "Invalid month or year"
            });
        }

        const sql = `
            SELECT
                b.id,
                b.category_id,
                c.name AS category_name,
                b.budget_amount,
                b.budget_month,
                b.budget_year,

                COALESCE(
                    (
                        SELECT SUM(e.amount)
                        FROM expenses e
                        WHERE e.user_id = b.user_id
                          AND e.category = c.name
                          AND e.expense_date >=
                              STR_TO_DATE(
                                  CONCAT(
                                      b.budget_year, '-',
                                      LPAD(b.budget_month, 2, '0'),
                                      '-01'
                                  ),
                                  '%Y-%m-%d'
                              )
                          AND e.expense_date <
                              DATE_ADD(
                                  STR_TO_DATE(
                                      CONCAT(
                                          b.budget_year, '-',
                                          LPAD(b.budget_month, 2, '0'),
                                          '-01'
                                      ),
                                      '%Y-%m-%d'
                                  ),
                                  INTERVAL 1 MONTH
                              )
                    ),
                    0
                ) AS spent_amount

            FROM budgets b

            INNER JOIN categories c
                ON c.id = b.category_id

            WHERE b.user_id = ?
              AND b.budget_month = ?
              AND b.budget_year = ?

            ORDER BY c.name ASC
        `;

        const [rows] = await db.query(sql, [
            userId,
            month,
            year
        ]);

        const budgets = rows.map((budget) => {
            const budgetAmount = Number(budget.budget_amount);
            const spentAmount = Number(budget.spent_amount);

            const remainingAmount = budgetAmount - spentAmount;

            const percentage = budgetAmount > 0
                ? (spentAmount / budgetAmount) * 100
                : 0;

            return {
                ...budget,
                budget_amount: budgetAmount,
                spent_amount: spentAmount,
                remaining_amount: remainingAmount,
                percentage: Number(percentage.toFixed(2)),
                status:
                    spentAmount > budgetAmount
                        ? "exceeded"
                        : percentage >= 80
                            ? "warning"
                            : "safe"
            };
        });

        const totalBudget = budgets.reduce(
            (sum, item) => sum + item.budget_amount,
            0
        );

        const totalSpent = budgets.reduce(
            (sum, item) => sum + item.spent_amount,
            0
        );

        res.status(200).json({
            budgets,
            summary: {
                totalBudget,
                totalSpent,
                remainingBudget: totalBudget - totalSpent
            }
        });

    } catch (error) {
        console.error("Get Budgets Error:", error);

        res.status(500).json({
            message: "Unable to fetch budgets"
        });
    }
};

// Update Budget
exports.updateBudget = async (req, res) => {
    try {
        const userId = req.user.id;
        const budgetId = req.params.id;

        const {
            category_id,
            budget_amount,
            budget_month,
            budget_year
        } = req.body;

        const validation = await validateBudget(
            userId,
            category_id,
            budget_amount,
            budget_month,
            budget_year
        );

        if (!validation.valid) {
            return res.status(400).json({
                message: validation.message
            });
        }

        const [result] = await db.query(
            `UPDATE budgets
             SET category_id = ?,
                 budget_amount = ?,
                 budget_month = ?,
                 budget_year = ?
             WHERE id = ? AND user_id = ?`,
            [
                category_id,
                budget_amount,
                budget_month,
                budget_year,
                budgetId,
                userId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Budget not found"
            });
        }

        res.status(200).json({
            message: "Budget updated successfully"
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Budget already exists for this category and month"
            });
        }

        console.error("Update Budget Error:", error);

        res.status(500).json({
            message: "Unable to update budget"
        });
    }
};

// Delete Budget
exports.deleteBudget = async (req, res) => {
    try {
        const [result] = await db.query(
            `DELETE FROM budgets
             WHERE id = ? AND user_id = ?`,
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Budget not found"
            });
        }

        res.status(200).json({
            message: "Budget deleted successfully"
        });

    } catch (error) {
        console.error("Delete Budget Error:", error);

        res.status(500).json({
            message: "Unable to delete budget"
        });
    }
};
