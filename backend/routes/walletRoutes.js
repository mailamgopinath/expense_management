
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");

const {
    createWallet,
    getWallets,
    updateWallet,
    deleteWallet,
    getWalletTransactions,
    addMoney,
    transferMoney,
    spendFromWallet,
    repayCreditCard
} = require("../controllers/walletController");

router.use(authMiddleware);

router.post("/", createWallet);
router.get("/", getWallets);

router.put("/:id", updateWallet);
router.delete("/:id", deleteWallet);

router.get("/:id/transactions", getWalletTransactions);

router.post("/:id/add-money", addMoney);
router.post("/transfer", transferMoney);
router.post("/:id/spend", spendFromWallet);
router.post("/:id/repayment", repayCreditCard);

module.exports = router;
