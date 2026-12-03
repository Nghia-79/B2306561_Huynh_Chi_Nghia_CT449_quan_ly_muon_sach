// file này khai báo các đường dẫn api cho nghiệp vụ mượn trả dưới tiền tố /api/borrows
// phân quyền chặt chẽ giữa thao tác của độc giả (DocGia) và thủ thư/quản trị viên (ThuThu, Admin)

const express = require("express");
const borrowController = require("../controllers/borrow.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

// mọi thao tác mượn trả đều bắt buộc phải đăng nhập trước
router.use(authenticate);

// nhóm route dành cho độc giả
router.post("/", authorize("DocGia"), borrowController.create);
router.get("/my", authorize("DocGia"), borrowController.getMyBorrows);
router.patch("/:id/cancel", authorize("DocGia"), borrowController.cancelMyBorrow);
router.patch("/:id/renew", authorize("DocGia"), borrowController.renewMyBorrow);

// nhóm route dành cho thủ thư và admin (đặt /export/csv trước /:id để không bị khớp nhầm)
router.get("/export/csv", authorize("ThuThu", "Admin"), borrowController.exportCsv);
router.get("/", authorize("ThuThu", "Admin"), borrowController.getAll);
router.patch("/:id/approve", authorize("ThuThu", "Admin"), borrowController.approve);
router.patch("/:id/reject", authorize("ThuThu", "Admin"), borrowController.reject);
router.patch("/:id/return", authorize("ThuThu", "Admin"), borrowController.markReturned);

module.exports = router;
