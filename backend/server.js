
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const billRoutes = require("./routes/billRoutes");
const walletRoutes = require("./routes/walletRoutes");
const app = express();
app.use(express.json());
app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}));
app.use(cookieParser());
// Authentication routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/incomes", require("./routes/incomeRoutes"));
app.use("/api/expenses", require("./routes/expenseRoutes"));
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/budgets", require("./routes/budgetRoutes"));
app.use("/api/savings", require("./routes/savingsRoutes"));
const recurringExpenseRoutes = require("./routes/recurringExpenseRoutes");
const {startRecurringExpenseJob} = require("./jobs/recurringExpenseJob");
// Register API route
app.use("/api/recurring-expenses", recurringExpenseRoutes);
// Start the daily recurring expense job
startRecurringExpenseJob();
const {startBillReminderJob} = require("./jobs/billReminderJob");
// Bill management APIs
app.use("/api/bills", billRoutes);
// Start bill reminder scheduler
startBillReminderJob();
app.use("/api/wallets", walletRoutes);
app.get("/", (req, res) => {
    res.send("Expense Management API is running");
});
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
