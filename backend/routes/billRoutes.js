
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const {createBill,getBills,updateBill,deleteBill,markBillPaid,getBillNotifications,markNotificationRead} = require("../controllers/billController");
router.use(authMiddleware);
router.post("/", createBill);
router.get("/", getBills);
router.put("/:id", updateBill);
router.delete("/:id", deleteBill);
router.patch("/:id/pay", markBillPaid);
router.get("/notifications", getBillNotifications);
router.patch("/notifications/:id/read",markNotificationRead);
module.exports = router;
