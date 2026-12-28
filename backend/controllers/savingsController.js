
const db = require("../config/db");

// Create Savings Goal
exports.createGoal = async (req, res) => {
    try {
        const userId = req.user.id;
        const {
            goal_name,
            target_amount,
            target_date,
            description
        } = req.body;

        if (
            !goal_name?.trim() ||
            !Number.isFinite(Number(target_amount)) ||
            Number(target_amount) <= 0 ||
            !target_date ||
            !/^\d{4}-\d{2}-\d{2}$/.test(target_date)
        ) {
            return res.status(400).json({
                message: "Please provide valid goal details"
            });
        }

        const [result] = await db.query(
            `INSERT INTO savings_goals
             (user_id, goal_name, target_amount, target_date, description)
             VALUES (?, ?, ?, ?, ?)`,
            [
                userId,
                goal_name.trim(),
                target_amount,
                target_date,
                description || null
            ]
        );

        res.status(201).json({
            message: "Savings goal created successfully",
            goalId: result.insertId
        });

    } catch (error) {
        console.error("Create Goal Error:", error);
        res.status(500).json({
            message: "Unable to create savings goal"
        });
    }
};

// Get All Savings Goals
exports.getGoals = async (req, res) => {
    try {
        const userId = req.user.id;

        const [goals] = await db.query(
            `SELECT
                g.id,
                g.goal_name,
                g.target_amount,
                g.target_date,
                g.description,
                g.status,
                g.created_at,
                COALESCE(SUM(sc.amount), 0) AS saved_amount
             FROM savings_goals g
             LEFT JOIN savings_contributions sc
                ON sc.goal_id = g.id
                AND sc.user_id = g.user_id
             WHERE g.user_id = ?
             GROUP BY
                g.id,
                g.goal_name,
                g.target_amount,
                g.target_date,
                g.description,
                g.status,
                g.created_at
             ORDER BY g.created_at DESC`,
            [userId]
        );

        const formattedGoals = goals.map((goal) => {
            const target = Number(goal.target_amount);
            const saved = Number(goal.saved_amount);
            const remaining = Math.max(target - saved, 0);

            const percentage = target > 0
                ? (saved / target) * 100
                : 0;

            return {
                ...goal,
                target_amount: target,
                saved_amount: saved,
                remaining_amount: remaining,
                percentage: Number(percentage.toFixed(2)),
                status:
                    saved >= target
                        ? "completed"
                        : goal.status
            };
        });

        res.status(200).json({
            goals: formattedGoals
        });

    } catch (error) {
        console.error("Get Goals Error:", error);
        res.status(500).json({
            message: "Unable to fetch savings goals"
        });
    }
};

// Update Savings Goal
exports.updateGoal = async (req, res) => {
    try {
        const userId = req.user.id;
        const goalId = req.params.id;

        const {
            goal_name,
            target_amount,
            target_date,
            description
        } = req.body;

        if (
            !goal_name?.trim() ||
            !Number.isFinite(Number(target_amount)) ||
            Number(target_amount) <= 0 ||
            !target_date ||
            !/^\d{4}-\d{2}-\d{2}$/.test(target_date)
        ) {
            return res.status(400).json({
                message: "Please provide valid goal details"
            });
        }

        const [result] = await db.query(
            `UPDATE savings_goals
             SET goal_name = ?,
                 target_amount = ?,
                 target_date = ?,
                 description = ?
             WHERE id = ? AND user_id = ?`,
            [
                goal_name.trim(),
                target_amount,
                target_date,
                description || null,
                goalId,
                userId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Savings goal not found"
            });
        }

        res.status(200).json({
            message: "Savings goal updated successfully"
        });

    } catch (error) {
        console.error("Update Goal Error:", error);
        res.status(500).json({
            message: "Unable to update savings goal"
        });
    }
};

// Add Savings Contribution
exports.addContribution = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const userId = req.user.id;
        const goalId = req.params.id;

        const {
            amount,
            contribution_date,
            note
        } = req.body;

        if (
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0 ||
            !contribution_date ||
            !/^\d{4}-\d{2}-\d{2}$/.test(contribution_date)
        ) {
            return res.status(400).json({
                message: "Please provide a valid amount and date"
            });
        }

        await connection.beginTransaction();

        const [goals] = await connection.query(
            `SELECT id, target_amount, status
             FROM savings_goals
             WHERE id = ? AND user_id = ?
             FOR UPDATE`,
            [goalId, userId]
        );

        if (goals.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Savings goal not found"
            });
        }

        const goal = goals[0];

        if (goal.status !== "active") {
            await connection.rollback();

            return res.status(400).json({
                message: "This savings goal is not active"
            });
        }

        const [totals] = await connection.query(
            `SELECT COALESCE(SUM(amount), 0) AS saved_amount
             FROM savings_contributions
             WHERE goal_id = ? AND user_id = ?`,
            [goalId, userId]
        );

        const currentSaved = Number(totals[0].saved_amount);
        const targetAmount = Number(goal.target_amount);
        const contributionAmount = Number(amount);

        if (currentSaved + contributionAmount > targetAmount) {
            await connection.rollback();

            return res.status(400).json({
                message: "Contribution exceeds the remaining goal amount",
                remainingAmount: Math.max(
                    targetAmount - currentSaved,
                    0
                )
            });
        }

        await connection.query(
            `INSERT INTO savings_contributions
             (goal_id, user_id, amount, contribution_date, note)
             VALUES (?, ?, ?, ?, ?)`,
            [
                goalId,
                userId,
                contributionAmount,
                contribution_date,
                note || null
            ]
        );

        const newSavedAmount = currentSaved + contributionAmount;

        if (newSavedAmount >= targetAmount) {
            await connection.query(
                `UPDATE savings_goals
                 SET status = 'completed'
                 WHERE id = ? AND user_id = ?`,
                [goalId, userId]
            );
        }

        await connection.commit();

        res.status(201).json({
            message: "Savings added successfully",
            savedAmount: newSavedAmount,
            remainingAmount: Math.max(
                targetAmount - newSavedAmount,
                0
            ),
            percentage: Number(
                ((newSavedAmount / targetAmount) * 100).toFixed(2)
            )
        });

    } catch (error) {
        await connection.rollback();

        console.error("Add Contribution Error:", error);

        res.status(500).json({
            message: "Unable to add savings"
        });
    } finally {
        connection.release();
    }
};

// Get Contribution History
exports.getContributions = async (req, res) => {
    try {
        const [contributions] = await db.query(
            `SELECT
                id,
                amount,
                contribution_date,
                note,
                created_at
             FROM savings_contributions
             WHERE goal_id = ? AND user_id = ?
             ORDER BY contribution_date DESC, id DESC`,
            [req.params.id, req.user.id]
        );

        res.status(200).json({
            contributions
        });

    } catch (error) {
        console.error("Contribution History Error:", error);

        res.status(500).json({
            message: "Unable to fetch contribution history"
        });
    }
};

// Delete Savings Goal
exports.deleteGoal = async (req, res) => {
    try {
        const [result] = await db.query(
            `DELETE FROM savings_goals
             WHERE id = ? AND user_id = ?`,
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Savings goal not found"
            });
        }

        res.status(200).json({
            message: "Savings goal deleted successfully"
        });

    } catch (error) {
        console.error("Delete Goal Error:", error);

        res.status(500).json({
            message: "Unable to delete savings goal"
        });
    }
};
