
const express = require("express");
const router = express.Router();
const authenticateUser = require("../middlewares/authMiddleware");
const {addIncome,getIncomes,getIncomeById,updateIncome,deleteIncome} = require("../controllers/incomeController");
// Add income
router.post("/", authenticateUser, addIncome);
// View all income and filter
router.get("/", authenticateUser, getIncomes);
// View single income
router.get("/:id", authenticateUser, getIncomeById);
// Update income
router.put("/:id", authenticateUser, updateIncome);
// Delete income
router.delete("/:id", authenticateUser, deleteIncome);
module.exports = router;
