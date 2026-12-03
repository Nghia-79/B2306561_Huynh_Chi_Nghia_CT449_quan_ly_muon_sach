// file này khai báo các đường dẫn api thống kê dưới tiền tố /api/stats
// tách riêng endpoint công khai cho trang chủ độc giả và endpoint dashboard cho thủ thư/admin

const express = require("express");
const statsController = require("../controllers/stats.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

// thống kê công khai hiển thị trên banner trang chủ độc giả
router.get("/public", statsController.getPublicSummary);

// thống kê tổng quan dashboard dành riêng cho thủ thư và quản trị viên
router.get(
  "/overview",
  authenticate,
  authorize("ThuThu", "Admin"),
  statsController.getOverview
);

module.exports = router;
