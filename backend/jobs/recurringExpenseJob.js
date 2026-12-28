
const cron = require("node-cron");
const db = require("../config/db");
const { getNextPaymentDate } = require("../services/recurringExpenseService");

function getToday() {
    // Use the server's local date. Set the server timezone to Asia/Kolkata.
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

async function processRecurringExpenses() {
    const today = getToday();

    try {
        const [dueExpenses] = await db.query(
            `SELECT id
             FROM recurring_expenses
             WHERE status = 'active'
               AND next_payment_date <= ?
               AND (end_date IS NULL OR end_date >= ?)
             ORDER BY next_payment_date ASC`,
            [today, today]
        );

        for (const item of dueExpenses) {
            const connection = await db.getConnection();

            try {
                await connection.beginTransaction();

                const [rows] = await connection.query(
                    `SELECT *
                     FROM recurring_expenses
                     WHERE id = ?
                       AND status = 'active'
                       AND next_payment_date <= ?
                       AND (end_date IS NULL OR end_date >= ?)
                     FOR UPDATE`,
                    [item.id, today, today]
                );

                if (!rows.length) {
                    await connection.rollback();
                    continue;
                }

                const recurring = rows[0];
                let paymentDate = recurring.next_payment_date
                    .toISOString?.().slice(0, 10) ||
                    String(recurring.next_payment_date).slice(0, 10);

                // Catch up every missed due date without skipping transactions.
                while (
                    paymentDate <= today &&
                    (!recurring.end_date ||
                     paymentDate <= String(recurring.end_date).slice(0, 10))
                ) {
                    await connection.query(
                        `INSERT INTO expenses
                         (user_id, category, amount, expense_date,
                          recurring_expense_id, recurring_payment_date)
                         VALUES (?, ?, ?, ?, ?, ?)
                         ON DUPLICATE KEY UPDATE id = id`,
                        [
                            recurring.user_id,
                            recurring.category,
                            recurring.amount,
                            paymentDate,
                            recurring.id,
                            paymentDate
                        ]
                    );

                    paymentDate = getNextPaymentDate(
                        paymentDate,
                        recurring.frequency,
                        recurring.start_date
                    );
                }

                const completed =
                    recurring.end_date &&
                    paymentDate > String(recurring.end_date).slice(0, 10);

                await connection.query(
                    `UPDATE recurring_expenses
                     SET next_payment_date = ?,
                         status = ?
                     WHERE id = ?`,
                    [
                        paymentDate,
                        completed ? "completed" : "active",
                        recurring.id
                    ]
                );

                await connection.commit();

            } catch (error) {
                await connection.rollback();
                console.error(
                    `Recurring expense ${item.id} failed:`,
                    error
                );
            } finally {
                connection.release();
            }
        }

    } catch (error) {
        console.error("Recurring expense job failed:", error);
    }
}

function startRecurringExpenseJob() {
    // Every day at 12:05 AM.
    cron.schedule(
        "5 0 * * *",
        processRecurringExpenses,
        { timezone: "Asia/Kolkata" }
    );

    console.log("Recurring expense job scheduled");
}

module.exports = {
    startRecurringExpenseJob,
    processRecurringExpenses
};
