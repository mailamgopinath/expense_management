
const express = require("express");
const router = express.Router();
const {getCategories,addCategory,updateCategory,deleteCategory} = require("../controllers/categoryController");
const authMiddleware = require("../middlewares/authMiddleware");
router.use(authMiddleware);
router.get("/", getCategories);
router.post("/", addCategory);
router.put("/:id", updateCategory);
router.delete("/:id", deleteCategory);
module.exports = router;
