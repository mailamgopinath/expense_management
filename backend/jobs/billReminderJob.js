
const cron = require("node-cron");
const db = require("../config/db");

function getToday() {
    return new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata"
    });
}

async function processBillReminders() {
    const today = getToday();

    try {
        // Step 1: Update unpaid bills whose due dates have passed
        await db.query(
            `UPDATE bills
             SET status = 'overdue'
             WHERE status = 'unpaid'
               AND due_date < ?`,
            [today]
        );

        // Step 2: Find bills whose reminder date is today
        const [dueBills] = await db.query(
            `SELECT
                id,
                user_id,
                bill_name,
                amount,
                due_date,
                reminder_days
             FROM bills
             WHERE status = 'unpaid'
               AND due_date >= ?
               AND DATE_SUB(
                    due_date,
                    INTERVAL reminder_days DAY
               ) = ?`,
            [today, today]
        );

        // Step 3: Create notifications
        for (const bill of dueBills) {
            const dueDate = new Date(
                `${bill.due_date.toISOString
                    ? bill.due_date.toISOString().slice(0, 10)
                    : String(bill.due_date).slice(0, 10)
                }T00:00:00.000Z`
            );

            const formattedDate = dueDate.toLocaleDateString(
                "en-IN",
                {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC"
                }
            );

            const message =
                `Your ${bill.bill_name} bill payment of ₹${bill.amount} ` +
                `is due on ${formattedDate}. Please make the payment.`;

            await db.query(
                `INSERT INTO bill_notifications
                 (user_id, bill_id, title, message, notification_date)
                 VALUES (?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE id = id`,
                [
                    bill.user_id,
                    bill.id,
                    `${bill.bill_name} Payment Reminder`,
                    message,
                    today
                ]
            );
        }

        console.log(
            `Bill reminders processed successfully: ${today}`
        );

    } catch (error) {
        console.error("Bill reminder job error:", error);
    }
}

function startBillReminderJob() {
    cron.schedule(
        "0 8 * * *",
        processBillReminders,
        {
            timezone: "Asia/Kolkata"
        }
    );

    console.log("Bill reminder job scheduled for 8:00 AM IST");
}

module.exports = {
    startBillReminderJob,
    processBillReminders
};
