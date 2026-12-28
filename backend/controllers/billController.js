
const db = require("../config/db");

const validReminderDays = [0, 1, 3, 7];

// Add a new bill
exports.createBill = async (req, res) => {
    try {
        const userId = req.user.id;

        const {
            bill_name,
            category,
            amount,
            due_date,
            reminder_days,
            description
        } = req.body;

        if (!bill_name || !amount || !due_date) {
            return res.status(400).json({
                message: "Bill name, amount and due date are required"
            });
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({
                message: "Enter a valid bill amount"
            });
        }

        if (!validReminderDays.includes(Number(reminder_days ?? 1))) {
            return res.status(400).json({
                message: "Invalid reminder days"
            });
        }

        const date = new Date(`${due_date}T00:00:00.000Z`);

        if (
            Number.isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== due_date
        ) {
            return res.status(400).json({
                message: "Invalid due date"
            });
        }

        const [result] = await db.query(
            `INSERT INTO bills
            (user_id, bill_name, category, amount,
             due_date, reminder_days, description)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                userId,
                bill_name.trim(),
                category || null,
                Number(amount),
                due_date,
                Number(reminder_days ?? 1),
                description || null
            ]
        );

        res.status(201).json({
            message: "Bill added successfully",
            billId: result.insertId
        });

    } catch (error) {
        console.error("Create bill error:", error);

        res.status(500).json({
            message: "Unable to create bill"
        });
    }
};

// Get all bills of logged-in user
exports.getBills = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                id,
                bill_name,
                category,
                amount,
                DATE_FORMAT(due_date, '%Y-%m-%d') AS due_date,
                reminder_days,
                status,
                DATE_FORMAT(paid_date, '%Y-%m-%d') AS paid_date,
                description,
                created_at
             FROM bills
             WHERE user_id = ?
             ORDER BY
                CASE status
                    WHEN 'overdue' THEN 1
                    WHEN 'unpaid' THEN 2
                    ELSE 3
                END,
                due_date ASC`,
            [req.user.id]
        );

        res.json(rows);

    } catch (error) {
        console.error("Get bills error:", error);

        res.status(500).json({
            message: "Unable to fetch bills"
        });
    }
};

// Update bill
exports.updateBill = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;

        const {
            bill_name,
            category,
            amount,
            due_date,
            reminder_days,
            description
        } = req.body;

        if (
            !bill_name ||
            !amount ||
            !due_date ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0 ||
            !validReminderDays.includes(Number(reminder_days))
        ) {
            return res.status(400).json({
                message: "Please provide valid bill details"
            });
        }

        const date = new Date(`${due_date}T00:00:00.000Z`);

        if (
            Number.isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== due_date
        ) {
            return res.status(400).json({
                message: "Invalid due date"
            });
        }

        const [result] = await db.query(
            `UPDATE bills
             SET bill_name = ?,
                 category = ?,
                 amount = ?,
                 due_date = ?,
                 reminder_days = ?,
                 description = ?,
                 status = 'unpaid'
             WHERE id = ?
               AND user_id = ?
               AND status != 'paid'`,
            [
                bill_name.trim(),
                category || null,
                Number(amount),
                due_date,
                Number(reminder_days),
                description || null,
                id,
                userId
            ]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Bill not found or already paid"
            });
        }

        res.json({
            message: "Bill updated successfully"
        });

    } catch (error) {
        console.error("Update bill error:", error);

        res.status(500).json({
            message: "Unable to update bill"
        });
    }
};

// Delete bill
exports.deleteBill = async (req, res) => {
    try {
        const [result] = await db.query(
            `DELETE FROM bills
             WHERE id = ?
               AND user_id = ?
               AND status != 'paid'`,
            [req.params.id, req.user.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Bill not found or already paid"
            });
        }

        res.json({
            message: "Bill deleted successfully"
        });

    } catch (error) {
        console.error("Delete bill error:", error);

        res.status(500).json({
            message: "Unable to delete bill"
        });
    }
};

// Mark bill as paid and create an expense transaction
exports.markBillPaid = async (req, res) => {
    let connection;

    try {
        const userId = req.user.id;
        const { id } = req.params;

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [bills] = await connection.query(
            `SELECT *
             FROM bills
             WHERE id = ? AND user_id = ?
             FOR UPDATE`,
            [id, userId]
        );

        if (!bills.length) {
            await connection.rollback();

            return res.status(404).json({
                message: "Bill not found"
            });
        }

        const bill = bills[0];

        if (bill.status === "paid") {
            await connection.rollback();

            return res.status(409).json({
                message: "This bill is already paid"
            });
        }

        const paidDate = new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata"
        });

        // Insert bill payment into existing expense table
        await connection.query(
            `INSERT INTO expenses
             (user_id, category, amount, expense_date)
             VALUES (?, ?, ?, ?)`,
            [
                userId,
                bill.category || bill.bill_name,
                bill.amount,
                paidDate
            ]
        );

        await connection.query(
            `UPDATE bills
             SET status = 'paid',
                 paid_date = ?
             WHERE id = ? AND user_id = ?`,
            [paidDate, id, userId]
        );

        await connection.commit();

        res.json({
            message: "Bill marked as paid and expense recorded successfully"
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error("Mark bill paid error:", error);

        res.status(500).json({
            message: "Unable to update bill payment"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// Get dashboard notifications
exports.getBillNotifications = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                id,
                bill_id,
                title,
                message,
                is_read,
                DATE_FORMAT(notification_date, '%Y-%m-%d')
                    AS notification_date,
                created_at
             FROM bill_notifications
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [req.user.id]
        );

        res.json(rows);

    } catch (error) {
        console.error("Get bill notifications error:", error);

        res.status(500).json({
            message: "Unable to fetch notifications"
        });
    }
};

// Mark notification as read
exports.markNotificationRead = async (req, res) => {
    try {
        const [result] = await db.query(
            `UPDATE bill_notifications
             SET is_read = TRUE
             WHERE id = ? AND user_id = ?`,
            [req.params.id, req.user.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        res.json({
            message: "Notification marked as read"
        });

    } catch (error) {
        console.error("Mark notification error:", error);

        res.status(500).json({
            message: "Unable to update notification"
        });
    }
};
