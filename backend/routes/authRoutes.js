
const express = require("express");
const router = express.Router();
const {register,login,forgotPassword,resetPassword,logout,getProfile} = require("../controllers/authController");
const authenticateUser = require("../middlewares/authMiddleware");
// Registration
router.post("/register", register);
// Login
router.post("/login", login);
// Forgot password
router.post("/forgot-password", forgotPassword);
// Reset password
router.post("/reset-password/:token", resetPassword);
// Logout
router.post("/logout", logout);
// Protected profile
router.get("/profile", authenticateUser, getProfile);
module.exports = router;
