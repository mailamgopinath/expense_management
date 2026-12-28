
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const {createRecurringExpense,getRecurringExpenses,updateRecurringExpense,updateRecurringStatus,deleteRecurringExpense} = require("../controllers/recurringExpenseController");
router.use(authMiddleware);
router.post("/", createRecurringExpense);
router.get("/", getRecurringExpenses);
router.put("/:id", updateRecurringExpense);
router.patch("/:id/status", updateRecurringStatus);
router.delete("/:id", deleteRecurringExpense);
module.exports = router;
