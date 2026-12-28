
const express = require("express");
const router = express.Router();

const {
    createGoal,
    getGoals,
    updateGoal,
    addContribution,
    getContributions,
    deleteGoal
} = require("../controllers/savingsController");

const authMiddleware = require("../middlewares/authMiddleware");

router.use(authMiddleware);

router.post("/", createGoal);
router.get("/", getGoals);
router.put("/:id", updateGoal);
router.delete("/:id", deleteGoal);

router.post("/:id/contributions", addContribution);
router.get("/:id/contributions", getContributions);

module.exports = router;
